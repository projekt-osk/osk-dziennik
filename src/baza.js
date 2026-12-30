"use strict";
/* baza.js – źródło w src/ (repo osk-dziennik); wersje prod i test buduje narzedzia/buduj.mjs */
/* ============================================================ zapis */
// Decyzja 14.11: w Podglądzie zapis zablokowany (tylko oglądanie). Blokada na wejściu (zdarzenia) + zabezpieczenie w zapisie.
const PV_MSG="Podgląd – zmiany wyłączone. Wróć do teraz, aby edytować.";
const pvBlok=()=>{if(!pvOn())return false;toast(PV_MSG);return true};
// Firestore (F-2026.11.25): zapis nie czeka na serwer – SDK zapisuje od razu w pamięci urządzenia, kolejność zachowuje samo,
// a offline zmiany czekają (także po zamknięciu karty) i wysyłają się po powrocie sieci. Błąd (np. brak uprawnień) → komunikat.
const zapisBlad=e=>{toast("Nie udało się zapisać ("+(e?.code||e?.message||e)+"). Sprawdź połączenie.");if(String(e?.code||"").includes("permission-denied"))dbBlad(e)};
function zapis(fn){if(!S.db){toast("Brak połączenia z bazą – zaloguj się.");return Promise.resolve()}try{fn().catch(zapisBlad)}catch(e){zapisBlad(e)}return Promise.resolve()}
const pgDot=c=>{if(c==="kursanci"||c==="jazdy")pgPlan()};  // P-045: każda zmiana kursanta/jazdy odświeża podgląd przełożonej
const put=(c,id,data)=>pvBlok()?Promise.resolve():(pgDot(c),zapis(()=>S.db.set(c,id,data)));
const rm=(c,id)=>pvBlok()?Promise.resolve():(pgDot(c),zapis(()=>S.db.del(c,id)));
function saveK(k,mut){if(pvBlok())return Promise.resolve();const c=clone(k);mut(c);S.K[c.id]=c;render();return put("kursanci",c.id,c)}
function syncStatus(id){const k=S.K[id];if(!k||k.kategoria!=="staly")return;const ns=saldo(k)>=30?"ukonczony":"w_trakcie";
  if(ns!==k.status){saveK(k,c=>c.status=ns);toast(ns==="ukonczony"?`${lab(id)}: 30 h – status „ukończony kurs”`:`${lab(id)}: wraca do „w trakcie kursu”`)}}
// P-022 (decyzja 14.11): jazdy nie mogą na siebie nachodzić – BLOKADA (nie ostrzeżenie) przy dodaniu i edycji jazdy
// (zmiana terminu, przywrócenie odwołanej, zatwierdzenie propozycji, potwierdzenie „czeka na kursanta”). Odwołana nie blokuje.
// Inne zmiany istniejącej jazdy (✓ Odbyta, uwagi, odwołanie) są dozwolone także przy starej kolizji z danych.
const konJ=j=>j.od+j.h*60;
function kolizjaZ(L,pomin){if(!L||L.status==="odwołana")return null;const e=+L.od+L.h*60;
  return Object.values(S.J).filter(j=>j.id!==L.id&&!(pomin&&pomin.has(j.id))&&j.status!=="odwołana"&&j.data===L.data&&j.od<e&&+L.od<konJ(j)).sort((a,b)=>a.od-b.od)[0]||null}
function kolizjaTxt(j){return `Termin koliduje z jazdą: ${lab(j.kursant)}, ${DN[dow(j.data)].toLowerCase()} ${fd(j.data)}, ${t2s(j.od)}–${t2s(konJ(j))}${j.status==="propozycja"?" (propozycja)":j.status===CZEKA?" (czeka na kursanta)":""}. Zmień termin albo odwołaj tamtą jazdę.`}
function sprawdzKol(L,orig){if(L.status==="odwołana")return false;if(!orig)return true;
  if(orig.data!==L.data||+orig.od!==+L.od||+orig.h!==+L.h||orig.status==="odwołana")return true;
  return (orig.status==="propozycja"||orig.status===CZEKA)&&orig.status!==L.status}
const kolBlok=(L,orig)=>sprawdzKol(L,orig)?kolizjaZ(L):null;
function saveJ(L,oldK){if(pvBlok())return false;const kj=kolBlok(L,S.J[L.id]);if(kj){toast(kolizjaTxt(kj));return false}
  S.J[L.id]=L;render();put("jazdy",L.id,L);syncStatus(L.kursant);if(oldK&&oldK!==L.kursant)syncStatus(oldK);return true}
function nextNum(prefix,field,len){const ids=prefix==="J_"?Object.keys(S.J):Object.keys(S.K).filter(x=>x.startsWith(prefix));
  const mx=Math.max(0,...ids.map(x=>parseInt(x.slice(prefix.length),10)||0));return Math.max(mx+1,S.META?.nastepne_id?.[field]||0)}
function bumpMeta(field,n){const m=clone(S.META||{});m.nastepne_id=m.nastepne_id||{};m.nastepne_id[field]=n+1;S.META=m;put("ustawienia","meta",m)}

/* ============================================================ P-045: podgląd przełożonej */
// Kolekcje pg_jazdy i pg_kursanci = okrojona kopia danych, jedyne czytelne dla konta przełożonej (reguły Firestore).
// Budowane w całości z S (pgZbuduj); pgSync zapisuje tylko różnice względem stanu z bazy (S.PG z nasłuchu), sila=true – wszystko.
// Nie wchodzą do kopii zapasowej (kopia czyta tylko kursanci/jazdy/koszty/ustawienia).
const PG_ST=["zaplanowana","odbyta"];
// P-055: komentarze do ✕ przy umiejętnościach „Do poprawy” – jak w Trybie jazdy: od ostatniego ✓, najwyżej 3, od najnowszego
function pgKom(k,nr){const l=((k.oznaczenia||{})[nr]||[]).filter(x=>S.J[x[0]]&&S.J[x[0]].status!=="odwołana").sort((a,b)=>key(S.J[a[0]]).localeCompare(key(S.J[b[0]])));
  return l.slice(l.map(x=>x[1]).lastIndexOf("V")+1).filter(x=>x[2]).slice(-3).reverse().map(x=>({data:S.J[x[0]].data,txt:x[2]}))}
function pgKursant(k){const id=k.id,js=jOf(id).filter(isKurs),um=n=>(n+" "+(skill(n)?.nazwa||"")).trim(),kom=doPop(k).flatMap(n=>pgKom(k,n).map(x=>({um:um(n),...x})));
  return{id,etykieta:lab(id),kategoria:k.kategoria,status:k.status,
    godziny:{saldo:saldo(k),zaplanowane:sumH(js.filter(j=>j.status==="zaplanowana")),czeka:sumH(js.filter(j=>j.status===CZEKA)),limit:k.kategoria==="staly"?30:null,dodatkowe:k.status==="ukonczony"?dodat(k):0,...(uInnych(k)?{inni:uInnych(k)}:{})}, // P-048: inni = godziny u innych instruktorów (w saldzie)
    doPoprawy:doPop(k).map(um),...(kom.length?{komentarze:kom}:{}),uwagi:k.uwagi||"",dostepnosc:k.dostepnosc||null,
    wyjatki:(k.wyjatki||[]).map(e=>({od:e.od,do:e.do,okna:e.okna||[]}))}}
function pgJazda(j){const doM=j.do!=null?+j.do:+j.od+j.h*60;
  if(isKow(j.kursant))return{data:j.data,od:+j.od,do:doM,h:+j.h,status:j.status,rodzaj:j.rodzaj||"",kursant:j.kursant,etykieta:lab(j.kursant)};
  // inni kursanci: u przełożonej niewidoczni (decyzja 18.12 – bez „zajęte”)
  return null}
function pgZbuduj(){const pj={},pk={};
  Object.values(S.J).forEach(j=>{if(!PG_ST.includes(j.status))return;const d=pgJazda(j);if(d)pj[j.id]=d});
  Object.values(S.K).forEach(k=>{if(k.osk_kowalik)pk[k.id]=pgKursant(k)});
  return{pg_jazdy:pj,pg_kursanci:pk}}
const pgKan=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,y)=>(o[y]=x[y],o),{}):x);
let pgT=0;
function pgPlan(){clearTimeout(pgT);pgT=setTimeout(()=>pgSync(false),400)}
// Zwraca liczbę zapisów albo false, gdy jeszcze nie można (brak bazy, dane lub stan pg jeszcze nie wczytane – także z pamięci offline).
function pgSync(sila){
  if(!S.db||!S.user||!S.PG||!S.PG.k||!S.PG.j||!S.PG.pg_jazdy||!S.PG.pg_kursanci)return false;
  if(!Object.keys(S.K).length&&!sila)return false;  // pusta baza (np. pusta pamięć) – nie kasujemy podglądu automatycznie
  const N=pgZbuduj(),ops=[];
  for(const c of ["pg_jazdy","pg_kursanci"]){const st=S.PG[c]||{},nw=N[c];
    for(const[id,d]of Object.entries(nw))if(sila||!st[id]||pgKan(st[id])!==pgKan(d))ops.push(["set",c,id,d]);
    for(const id of Object.keys(st))if(!nw[id])ops.push(["del",c,id])}
  for(let i=0;i<ops.length;i+=400){const p=ops.slice(i,i+400);zapis(()=>S.db.batch(p))}
  return ops.length}

/* ============================================================ toast */
let toastT;function toast(m){const t=document.getElementById("toast");t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3600)}

