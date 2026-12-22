"use strict";
/* demo.js – dane wersji demonstracyjnej: 13 zmyślonych osób, jazdy i koszty. Daty liczone od dnia wczytania, tylko dni robocze.
   Każda sytuacja występuje raz, żeby ekran był czytelny (opis: demoHtml). Wczytanie zastępuje CAŁĄ zawartość demo. */
// Święta i dni wolne (stałe + ruchome liczone od Wielkanocy) – w demo zaznaczone jako wolne instruktora
function demoSwieta(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),
    w=iso(new Date(y,Math.floor((h+l-7*m+114)/31)-1,(h+l-7*m+114)%31+1));
  return{[y+"-01-01"]:"Nowy Rok",[y+"-01-06"]:"Trzech Króli",[addD(w,1)]:"Poniedziałek Wielkanocny",[y+"-05-01"]:"1 maja",[y+"-05-03"]:"3 maja",[addD(w,60)]:"Boże Ciało",
    [y+"-08-15"]:"15 sierpnia",[y+"-11-01"]:"Wszystkich Świętych",[y+"-11-11"]:"11 listopada",[y+"-12-24"]:"Wigilia",[y+"-12-25"]:"Boże Narodzenie",[y+"-12-26"]:"Boże Narodzenie",[y+"-12-31"]:"Sylwester"}}
function demoDane(){
  const t0=realToday(),rok=+t0.slice(0,4),SW=Object.assign({},demoSwieta(rok-1),demoSwieta(rok),demoSwieta(rok+1));
  const rob=d=>dow(d)<5&&!SW[d],krok=(d,s)=>{do d=addD(d,s);while(!rob(d));return d};
  const W={0:rob(t0)?t0:krok(t0,1)};for(let i=1;i<=5;i++){W[i]=krok(W[i-1],1);W[-i]=krok(W[-i+1],-1)}   // W[0] = dziś (albo najbliższy dzień roboczy)
  const tydz={};for(let i=0;i<5;i++)tydz[i]=[[480,1200]];tydz[5]=[];tydz[6]=[];
  const od=addD(monday(t0),-28),konc=addD(t0,120);
  const INST={okresy:[{od,do:null,tydzien:tydz}],wyjatkowo_do:1260,stawka:120,
    wyjatki:Object.entries(SW).filter(([d])=>d>=od&&d<=konc&&dow(d)<5).sort().map(([data,powod])=>({data,okna:[],powod}))};
  const U=[["1.1","Pozycja za kierownicą"],["1.2","Ruszanie i zatrzymywanie"],["1.3","Zmiana biegów"],["1.4","Ruszanie pod górę"],
    ["2.1","Przejścia dla pieszych","o"],["2.2","Przejazdy kolejowe","o"],["2.3","Przystanki i szkoły","o"],["3.1","Jezdnia jednokierunkowa","o"],["3.2","Wybór pasa ruchu","o"],
    ["4.1","Skrzyżowania równorzędne","o"],["4.2","Skrzyżowania ze światłami","o"],["4.3","Ronda","o"],["5.1","Zmiana pasa ruchu"],["5.2","Wyprzedzanie i omijanie"],["5.3","Zawracanie"],
    ["6.1","Parkowanie prostopadłe"],["6.2","Parkowanie równoległe"],["7.1","Pas ruchu"],["7.2","Zatrzymanie w wyznaczonym miejscu"]].map(([nr,nazwa,o])=>({nr,nazwa,sekcja:o?"obserwacje":"cwiczenia"}));
  const MIEJ=["Plac manewrowy","Centrum","Obwodnica","Osiedle – strefa 30","Trasa egzaminacyjna"],TEO=["Pierwszeństwo","Znaki i sygnały","Obsługa pojazdu","Pierwsza pomoc"];
  const K={},J=[];
  const os=(id,imie,nazw,h,okno,o)=>{const dor=id.startsWith("DO"),d={};for(let i=0;i<7;i++)d[i]=okno&&i<5?[okno.slice()]:[];
    K[id]=Object.assign({id,imie,litery:nazw,kategoria:dor?"dorywczy":"staly",status:dor?"dorywczy":h>=30?"ukonczony":"w_trakcie",aktywny:true,saldo_przed:h,dodatkowe_przed:0,
      dostepnosc:okno?d:null,wyjatki:[],preferencje:"",oznaczenia:{},miejsca:Object.fromEntries(MIEJ.map(m=>[m,[]])),teoria:Object.fromEntries(TEO.map(x=>[x,false])),teoriaJ:{},uwagi:""},o||{})};
  os("ID_001","Anna","Kowalska",2,[480,840]);
  os("ID_002","Piotr","Zieliński",8,[480,840]);
  os("ID_003","Zuzanna","Wójcik",24,[720,1200],{uwagi:"Kończy kurs – egzamin wewnętrzny po ostatniej jeździe."});
  os("ID_004","Jakub","Kamiński",30,[480,1200]);
  os("ID_005","Maja","Lewandowska",4,[720,1200],{wyjatki:[{od:W[0],do:W[0],okna:[[900,1200]],powod:"Praca do 15:00"}]});   // dziś jazda 14:30 → ostrzeżenie „Poza dostępnością kursanta”
  os("ID_006","Tomasz","Szymański",0,[900,1200],{uwagi:"Nowy kursant – jeszcze bez jazd."});
  os("ID_007","Natalia","Dąbrowska",4,[480,1020],{jazdy_inni:[{id:1,h:2,data:W[-5],notatka:"Zastępstwo – jazda z innym instruktorem"}]});
  os("ID_008","Michał","Król",8,[720,1200],{woli_3h:true,preferencje:"Woli dłuższe jazdy po południu."});
  // zaczynają kurs dopiero w kolejnym tygodniu grafiku – dzięki nim generator ma kim wypełnić resztę miesiąca
  os("ID_009","Julia","Adamska",0,[840,1200]);
  os("ID_010","Kacper","Lis",0,[480,840]);
  os("ID_011","Wiktor","Baran",0,[600,1080]);
  os("DO_001","Karolina","Mazur",0,null);
  os("DO_002","Oskar","Pawlak",0,null);
  const teraz=t0===W[0]?nowMin():-1;
  const jz=(w,od,h,kursant,status,o)=>{const data=W[w],id="J_"+String(J.length+1).padStart(4,"0"),dor=kursant.startsWith("DO");
    if(w===0&&status==="zaplanowana"&&od+h*60<=teraz)status="odbyta";
    J.push(Object.assign({id,data,od,do:od+h*60,h,kursant,rodzaj:dor?"dorywcza":"kurs",status,uwagi:""},o||{}));return id};
  const O="odbyta",Z="zaplanowana",P="propozycja",C=CZEKA;
  // ostatnie dni robocze
  const a1=jz(-4,480,2,"ID_001",O),p1=jz(-4,600,2,"ID_002",O),n1=jz(-4,720,2,"ID_007",O),z1=jz(-4,870,2,"ID_003",O);
  const n2=jz(-3,480,2,"ID_007",O);jz(-3,600,2,"DO_001",O);const m1=jz(-3,720,3,"ID_008",O);
  const a2=jz(-2,480,2,"ID_001",O),p2=jz(-2,600,2,"ID_002",O);jz(-2,720,2,"ID_004",O,{rodzaj:"dodatkowa",platnosc:"gotowka",kwota:240});const l1=jz(-2,870,2,"ID_005",O);
  jz(-1,480,2,"ID_007",O);jz(-1,600,2,"DO_002",O);jz(-1,720,2,"ID_008",Z);                                    // niezamknięta → „Do zamknięcia”
  // dziś – zwykły, pełny dzień z przerwą
  jz(0,480,2,"ID_001",Z);jz(0,600,2,"ID_002",Z);jz(0,720,2,"ID_003",Z);jz(0,870,2,"ID_005",Z,{uwagi:"Start spod dworca"});
  // kolejne dni robocze
  jz(1,480,2,"ID_007",Z);jz(1,600,2,"DO_001",Z);jz(1,720,2,"ID_002","odwołana",{uwagi:"Choroba"});jz(1,840,3,"ID_008",Z);   // odwołana → luka 12:00–14:00
  jz(2,480,2,"ID_001",P);jz(2,600,2,"ID_002",Z);jz(2,720,2,"ID_005",C);jz(2,870,2,"ID_003",Z);
  jz(3,480,2,"ID_008",Z);jz(3,600,2,"ID_004",Z,{rodzaj:"dodatkowa",platnosc:"przelew"});jz(3,720,2,"ID_005",C);jz(3,870,2,"ID_007",P);  // Michał o 8:00 → poza dostępnością
  jz(4,480,2,"ID_001",P);
  // dalszy grafik: od końca powyższych jazd do 10.01.2027 (później: do końca następnego tygodnia); reszta miesiąca zostaje dla generatora
  const stop=t0<"2027-01-04"?"2027-01-10":addD(monday(W[4]),dow(W[4])<2?6:13);
  const WZOR=[[[480,2,"ID_001"],[600,2,"ID_010"],[720,3,"ID_008"],[930,2,"ID_006"]],
    [[480,2,"ID_002"],[600,2,"ID_007"],[720,2,"ID_005"],[870,2,"ID_009"],[990,2,"ID_006"]],
    [[480,2,"ID_001"],[600,2,"ID_011"],[720,2,"ID_010"],[870,3,"ID_008"]],
    [[480,2,"ID_007"],[600,2,"ID_002"],[720,2,"ID_005"],[870,2,"ID_011"],[990,2,"ID_009"]],
    [[480,2,"ID_010"],[600,2,"DO_001"],[720,2,"ID_011"],[870,2,"ID_009"]]];
  for(let d=krok(W[4],1),i=0;d<=stop;d=krok(d,1),i++){W["n"+i]=d;WZOR[i%5].forEach(([od,h,k])=>jz("n"+i,od,h,k,Z))}
  ["ID_009","ID_010","ID_011"].forEach(k=>{const p=J.filter(j=>j.kursant===k).map(j=>j.data).sort()[0]||addD(stop,1);K[k].wyjatki=[{od,do:addD(p,-1),okna:[],powod:"Kurs od "+fd(p)}]});
  // karta postępów
  K.ID_001.oznaczenia={"1.2":[[a1,"X"],[a2,"V"]],"1.3":[[a1,"X"],[a2,"X"]],"6.1":[[a2,"X"]],"3.2":[[a2,"V"]]};
  K.ID_002.oznaczenia={"4.3":[[p1,"X"],[p2,"V"]],"5.1":[[p2,"V"]],"6.2":[[p2,"X"]]};
  K.ID_003.oznaczenia={"4.1":[[z1,"V"]],"6.2":[[z1,"V"]],"7.1":[[z1,"V"]]};
  K.ID_005.oznaczenia={"1.4":[[l1,"X"]]};K.ID_007.oznaczenia={"4.3":[[n1,"X"],[n2,"V"]]};K.ID_008.oznaczenia={"5.2":[[m1,"V"]]};
  const byl=(k,m,l)=>K[k].miejsca[m]=l;byl("ID_001","Plac manewrowy",[a1]);byl("ID_001","Osiedle – strefa 30",[a2]);byl("ID_002","Centrum",[p1,p2]);byl("ID_002","Obwodnica",[p2]);byl("ID_003","Trasa egzaminacyjna",[z1]);byl("ID_007","Centrum",[n1,n2]);byl("ID_008","Obwodnica",[m1]);
  const zal=(k,t,j)=>{K[k].teoria[t]=true;if(j)K[k].teoriaJ[t]=j};zal("ID_001","Obsługa pojazdu",a1);zal("ID_002","Pierwszeństwo",p1);TEO.forEach(t=>zal("ID_003",t,z1));TEO.forEach(t=>zal("ID_004",t));zal("ID_007","Znaki i sygnały",n1);
  const KO=[{id:"KO_demo1",data:W[-2],rodzaj:"Paliwo",kwota:210,notatka:""},{id:"KO_demo2",data:W[-1],rodzaj:"Inne",kwota:35,notatka:"Myjnia"}];
  const META={nastepne_id:{ID:12,DO:3,jazda:J.length+1},slowniki:{umiejetnosci:U,miejsca:MIEJ,teoria:TEO},ostatnia_kopia:t0,demo_od:t0};
  return{INST,META,K:Object.values(K),J,KO}}
function demoWczytaj(){const D=demoDane(),ops=[];
  const nowe={kursanci:D.K,jazdy:D.J,koszty:D.KO},stare={kursanci:S.K,jazdy:S.J,koszty:S.KO||{}};
  for(const c in nowe){const ids=new Set(nowe[c].map(x=>x.id));Object.keys(stare[c]).forEach(id=>{if(!ids.has(id))ops.push(["del",c,id])});nowe[c].forEach(x=>ops.push(["set",c,x.id,x]))}
  ops.push(["set","ustawienia","instruktor",D.INST],["set","ustawienia","meta",D.META]);
  S.K=Object.fromEntries(D.K.map(k=>[k.id,k]));S.J=Object.fromEntries(D.J.map(j=>[j.id,j]));S.KO=Object.fromEntries(D.KO.map(o=>[o.id,o]));S.INST=D.INST;S.META=D.META;
  S.dz=null;S.week=null;S.day=null;S.genRes=null;
  for(let i=0;i<ops.length;i+=400){const p=ops.slice(i,i+400);zapis(()=>S.db.batch(p))}
  render();toast("Dane demo wczytane od nowa")}
const demoBtn=t=>`<button class="btn${S.demoArm?" warnb":""}" data-act="demoGo">${S.demoArm?"Zmiany znikną – dotknij ponownie":t}</button>`;
// Dane sprzed innego dnia: grafik „ucieka” w przeszłość – jeden pasek z przyciskiem odświeżenia
function demoPasek(){const o=S.META&&S.META.demo_od;if(!o||o===realToday())return "";
  return `<div class="banner info row"><span class="grow">Dane demo są z ${fdy(o)}. Odśwież je, żeby grafik pasował do dzisiejszej daty.</span>${demoBtn("Odśwież dane")}</div>`}
function demoHtml(){return `<section class="card"><h3>Wersja demo</h3><p class="small muted">Wszyscy kursanci są zmyśleni, a zmiany widzą wszystkie osoby z dostępem. Nie wpisuj prawdziwych danych.</p><div class="row" style="margin-top:10px">${demoBtn("Zacznij od nowa")}</div></section>`}
