"use strict";
/* podglad/podglad.js – P-045: strona przełożonej (OSK Kowalik), tylko odczyt.
   Dane: wyłącznie pg_jazdy i pg_kursanci (okrojona kopia zapisywana przez aplikację instruktora – baza.js pgSync).
   Korzysta z ../jadro.js (daty, formaty, S, isKow) i ../tydzien-pdf.js (rejDane, rejKartaHtml, rejCanvas, pdfZapisz). */
S.view="tydzien";S.K={};S.J={};S.week=null;S.pk=null;S.pj=null;S.rejKM=null;S.pgUser=undefined;S.pgErr=null;S.pgGot={j:false,k:false};
const konJ=j=>j.do!=null?+j.do:+j.od+(+j.h||0)*60;
const hJ=j=>(konJ(j)-j.od)/60;
const etyk=id=>(S.K[id]&&S.K[id].etykieta)||"Kursant";
let toastT;function toast(m){const t=document.getElementById("toast");t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3600)}
const pill=s=>`<span class="pill ${s==="odbyta"?"ok":"acc"}">${esc(s)}</span>`;

/* ---------------------------------------------------------- tydzień */
function tydDni(mon){const D=[...Array(7)].map((_,i)=>addD(mon,i)),sun=D[6];
  const wj=Object.values(S.J).filter(j=>j.data>=mon&&j.data<=sun);
  const vis=D.map((d,i)=>i<5||wj.some(j=>j.data===d));vis[5]=vis[5]||vis[6];
  let st=360,en=1200;wj.forEach(j=>{st=Math.min(st,Math.floor(j.od/60)*60);en=Math.max(en,Math.ceil(konJ(j)/60)*60)});en=Math.min(en,1440);
  return{D,sun,wj,vis,st,en}}
const pgWaski=()=>window.matchMedia("(max-width:599px)").matches; // telefon w pionie: lista dni zamiast siatki
function pgTydHtml(){const mon=S.week,T=tydDni(mon),TY=36,y=m=>((m-T.st)/60*TY).toFixed(1),HH=(T.en-T.st)/60*TY;
  const kow=T.wj.filter(j=>!j.zajete),zaj=T.wj.filter(j=>j.zajete);
  const dni=T.D.filter((d,i)=>T.vis[i]);
  let g=`<div class="tyw"><div class="tyg" style="grid-template-columns:40px repeat(${dni.length},minmax(104px,1fr))"><div></div>`;
  g+=dni.map(d=>`<div class="tyhd${d===today()?" today":""}">${DN[dow(d)]} ${fd(d)}</div>`).join("");
  g+=`<div class="tyl" style="height:${HH}px">`;for(let m=T.st;m<T.en;m+=60)g+=`<span style="top:${y(m)}px">${m/60}</span>`;g+=`</div>`;
  dni.forEach(d=>{let c=`<div class="tycol pgcol" style="height:${HH}px;background-size:100% ${TY}px">`;
    T.wj.filter(j=>j.data===d).sort((a,b)=>a.od-b.od).forEach(j=>{const pos=`top:${(+y(j.od)+1).toFixed(1)}px;height:${(hJ(j)*TY-2).toFixed(1)}px`;
      if(j.zajete)c+=`<div class="tyb zaj" style="${pos}"><b>zajęte</b><span>${t2s(j.od)}–${t2s(konJ(j))}</span></div>`;
      else c+=`<button class="tyb${j.status==="odbyta"?" odb":""}${S.pj===j.id?" sel":""}" data-act="pj" data-id="${esc(j.id)}" style="${pos}"><b>${esc(j.etykieta||etyk(j.kursant))}</b><span>${t2s(j.od)}–${t2s(konJ(j))}</span></button>`});
    g+=c+`</div>`});
  g+=`<div class="tyr0">Suma h</div>`+dni.map(d=>`<div class="tyr num">${hs(sumH(T.wj.filter(j=>j.data===d).map(j=>({h:hJ(j)}))))||""}</div>`).join("");
  g+=`</div></div>`;
  if(pgWaski()){g=`<div class="pglist">`+dni.map(d=>{const L=T.wj.filter(j=>j.data===d&&!j.zajete).sort((a,b)=>a.od-b.od);
      return `<div class="pgday${d===today()?" today":""}"><div class="pgday-h"><b>${DNI[dow(d)]} ${fd(d)}</b><span class="small muted num">${L.length?hs(sumH(L.map(j=>({h:hJ(j)}))))+" h":"brak jazd"}</span></div>`+
        L.map(j=>`<button class="pgli${j.status==="odbyta"?" odb":""}${S.pj===j.id?" sel":""}" data-act="pj" data-id="${esc(j.id)}"><span class="num">${t2s(j.od)}–${t2s(konJ(j))}</span><b>${esc(j.etykieta||etyk(j.kursant))}</b><span class="small muted">${hJ(j)} h${j.status==="odbyta"?" ✓":""}</span></button>`).join("")+`</div>`}).join("")+`</div>`}
  let det="";const j=S.pj&&S.J[S.pj];
  if(j&&!j.zajete)det=`<div class="pgdet" role="region" aria-label="Szczegóły jazdy"><div class="sec-h"><h3>${esc(j.etykieta||etyk(j.kursant))}</h3><button class="btn ghost sm" data-act="pjClose">Zamknij</button></div>
    <table class="mini"><tr><td>Data</td><td>${DNI[dow(j.data)]} ${fdy(j.data)}</td></tr><tr><td>Godziny</td><td class="num">${t2s(j.od)}–${t2s(konJ(j))} (${hJ(j)} h)</td></tr><tr><td>Rodzaj</td><td>${esc(j.rodzaj||"")}</td></tr><tr><td>Status</td><td>${pill(j.status)}</td></tr></table>
    ${S.K[j.kursant]?`<button class="btn sm" style="margin-top:8px" data-act="pk" data-id="${esc(j.kursant)}">Karta kursanta ›</button>`:""}</div>`;
  return `<section class="card tyd"><div class="sec-h"><div><b>Tydzień ${fd(mon)} – ${fdy(T.sun)}</b><br><span class="small muted num">OSK Kowalik ${hs(sumH(kow.map(j=>({h:hJ(j)}))))} h (odbyte ${hs(sumH(kow.filter(j=>j.status==="odbyta").map(j=>({h:hJ(j)}))))} h)</span></div>
    <div class="row noprint"><button class="btn sm" data-act="tydNav" data-n="-7" aria-label="Poprzedni tydzień">‹</button>${mon!==monday(today())?`<button class="btn sm" data-act="tydNav" data-n="0" aria-label="Wróć do bieżącego tygodnia">Bieżący</button>`:""}<button class="btn sm" data-act="tydNav" data-n="7" aria-label="Następny tydzień">›</button></div></div>
    ${g}${det}
    <div class="row noprint" style="margin-top:10px"><button class="btn pri" data-act="tydPdf">Pobierz PDF</button></div>
    <p class="gridnote noprint">Dotknij jazdy, aby zobaczyć szczegóły.</p></section>`}
// PDF A4 poziomo (jak karta tygodnia instruktora, bez kosztów i gotówki)
function pgTydCanvas(mon){const T=tydDni(mon),dni=T.D.filter((d,i)=>T.vis[i]);
  const W=1754,H=1240,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  g.fillStyle="#fff";g.fillRect(0,0,W,H);g.fillStyle="#000";g.strokeStyle="#000";g.textBaseline="middle";
  const F=(s,b)=>{g.font=(b?"700 ":"400 ")+s+'px "Atkinson Hyperlegible", Arial, sans-serif'};
  const fit=(t,w)=>{if(g.measureText(t).width<=w)return t;while(t.length>1&&g.measureText(t+"…").width>w)t=t.slice(0,-1);return t+"…"};
  const M=60,LW=96,TW=W-2*M-LW,CW=TW/dni.length,kow=T.wj.filter(j=>!j.zajete);
  F(38,1);g.textAlign="left";g.fillText("Karta tygodnia "+fd(mon)+" – "+fdy(T.sun)+" · OSK Kowalik",M,56);
  F(23);g.fillText(`OSK Kowalik ${hs(sumH(kow.map(j=>({h:hJ(j)}))))} h (odbyte ${hs(sumH(kow.filter(j=>j.status==="odbyta").map(j=>({h:hJ(j)}))))} h)`,M,104);
  const SH=40,HR=38,y0=130,gy=y0+HR,gh=H-M-SH-gy,TH=gh/((T.en-T.st)/60),yy=m=>gy+(m-T.st)/60*TH,x0=M+LW;
  F(21,1);g.textAlign="center";dni.forEach((d,i)=>g.fillText(DN[dow(d)]+" "+fd(d),x0+(i+.5)*CW,y0+HR/2));
  g.lineWidth=1;g.strokeStyle="#BBB";g.beginPath();for(let m=T.st;m<=T.en;m+=60){g.moveTo(M+LW-6,yy(m));g.lineTo(x0+TW,yy(m))}g.stroke();
  g.fillStyle="#000";F(19);g.textAlign="right";for(let m=T.st;m<T.en;m+=60)g.fillText(String(m/60),M+LW-12,yy(m)+13);
  dni.forEach((d,i)=>T.wj.filter(j=>j.data===d).forEach(j=>{const bx=x0+i*CW+4,by=yy(j.od)+2,bw=CW-8,bh=hJ(j)*TH-4,tm=t2s(j.od)+"–"+t2s(konJ(j));
    if(j.zajete){g.fillStyle="#E4E4E4";g.fillRect(bx,by,bw,bh);g.strokeStyle="#999";g.lineWidth=1;g.strokeRect(bx,by,bw,bh);g.fillStyle="#555";g.textAlign="left";F(18);g.fillText(bh>=54?"zajęte":"zajęte "+tm,bx+10,by+(bh>=54?bh/2-12:bh/2));if(bh>=54){F(17);g.fillText(tm,bx+10,by+bh/2+13)}return}
    g.fillStyle="#DCE6FB";g.fillRect(bx,by,bw,bh);g.strokeStyle="#1E4FD8";g.lineWidth=1.5;g.strokeRect(bx,by,bw,bh);g.fillStyle="#1E4FD8";g.fillRect(bx,by,5,bh);g.fillStyle="#000";g.textAlign="left";
    const nmT=(j.etykieta||etyk(j.kursant))+(j.status==="odbyta"?" ✓":"");
    if(bh>=54){F(22,1);g.fillText(fit(nmT,bw-18),bx+14,by+bh/2-12);F(19);g.fillText(tm,bx+14,by+bh/2+13)}
    else{F(17,1);g.fillText(fit(nmT,bw-110),bx+12,by+bh/2);F(16);g.textAlign="right";g.fillText(tm,bx+bw-8,by+bh/2)}}));
  g.strokeStyle="#000";g.lineWidth=1.5;g.beginPath();const yb=gy+gh,ys=yb+SH;
  [y0,gy,yb,ys].forEach(v=>{g.moveTo(M,v);g.lineTo(x0+TW,v)});g.moveTo(M,y0);g.lineTo(M,ys);for(let i=0;i<=dni.length;i++){g.moveTo(x0+i*CW,y0);g.lineTo(x0+i*CW,ys)}g.stroke();
  F(20,1);g.textAlign="center";g.fillText("Suma h",M+LW/2,ys-SH/2);
  dni.forEach((d,i)=>{const sh=sumH(T.wj.filter(j=>j.data===d).map(j=>({h:hJ(j)})));F(22,1);if(sh)g.fillText(hs(sh),x0+(i+.5)*CW,ys-SH/2)});
  return c}

/* ---------------------------------------------------------- kursanci */
function pgBar(G){if(G.limit==null)return "";const d=Math.min(30,G.saldo),p=Math.min(30-d,G.zaplanowane),c=Math.min(30-d-p,G.czeka);let s="";
  for(let i=0;i<30;i++)s+=`<span class="${i<d?"d":i<d+p?"p":i<d+p+c?"c":""}"></span>`;return `<div class="bar big" aria-label="${d} z 30 h, ${hs(p)} h zaplanowane, ${c} h czeka na potwierdzenie">${s}</div>`}
const KAT={staly:"kurs kat. B",OK:"OK",OL:"OL"};
const pgU=G=>Math.max(0,(G.saldo||0)-(G.inni||0)); // P-048: godziny u instruktora, bez godzin u innych
function pgKursanciHtml(){const L=Object.values(S.K).sort((a,b)=>String(a.etykieta).localeCompare(String(b.etykieta),"pl"));
  if(!L.length)return `<section class="card"><p class="small muted">Brak kursantów OSK Kowalik w podglądzie.</p></section>`;
  return `<section class="card"><div class="jl">${L.map(k=>{const G=k.godziny||{};return `<button class="krow pgk" data-act="pk" data-id="${esc(k.id)}"><b>${esc(k.etykieta)}</b><span class="small muted">${esc(KAT[k.kategoria]||k.kategoria||"")} · ${G.limit!=null?`${hs(Math.min(30,G.saldo||0))} / 30 h`:`${hs(pgU(G))} h`}${(k.doPoprawy||[]).length?` · do poprawy: ${k.doPoprawy.length}`:""}</span></button>`}).join("")}</div></section>`}
function jRowPg(j){return `<div class="jrow pgj"><span class="when">${fdl(j.data)} <span class="muted small">${t2s(j.od)}–${t2s(konJ(j))}</span></span><span class="what">${hJ(j)} h${j.rodzaj&&j.rodzaj!=="kurs"?` · ${esc(j.rodzaj)}`:""}</span><span>${pill(j.status)}</span></div>`}
function pgKartaHtml(k){const G=k.godziny||{},js=Object.values(S.J).filter(j=>j.kursant===k.id).sort(cmpJ);
  const fut=js.filter(j=>j.status==="zaplanowana"),past=js.filter(j=>j.status==="odbyta").reverse();
  let h=`<section class="card">`;
  if(G.limit==null)h+=`<div class="lbl">Wyjeżdżone u instruktora</div><div class="hero-n num">${hs(pgU(G))} <small>h</small></div>${G.inni?`<div class="small muted num">u innego instruktora ${hs(G.inni)} h · razem ${hs(G.saldo||0)} h</div>`:""}`;
  else h+=`<div class="row" style="align-items:flex-end;justify-content:space-between"><div><div class="lbl">Kurs kat. B</div><div class="hero-n num">${hs(Math.min(G.saldo||0,30))} <small>/ 30 h</small></div></div><div class="small muted num" style="text-align:right">pozostało <b style="color:var(--fg)">${hs(Math.max(0,30-(G.saldo||0)))} h</b>${G.zaplanowane?`<br>zaplanowane ${G.zaplanowane} h`:""}${G.czeka?`<br>czeka na potwierdzenie ${G.czeka} h`:""}${G.dodatkowe?`<br>dodatkowe ${G.dodatkowe} h`:""}</div></div><div style="margin-top:10px">${pgBar(G)}</div>`;
  h+=`</section><section class="card"><h3>Do poprawy</h3>${(k.doPoprawy||[]).length?`<div class="pgpop">${k.doPoprawy.map(t=>`<div class="pgpop-r"><span class="chip np">${esc(t)}</span>${(k.komentarze||[]).filter(x=>x.um===t).map(x=>`<div class="kom"><b class="num">${fd(x.data)}</b> ${esc(x.txt)}</div>`).join("")}</div>`).join("")}</div>`:`<p class="small muted" style="margin:4px 0 0">Brak.</p>`}</section>`;
  h+=`<section class="card"><h3>Jazdy</h3>${!js.length?`<p class="small muted">Brak jazd.</p>`:""}${fut.length?`<p class="lbl" style="margin:10px 0 2px">Zaplanowane</p><div class="jl">${fut.map(jRowPg).join("")}</div>`:""}${past.length?`<p class="lbl" style="margin:12px 0 2px">Odbyte (${past.length})</p><div class="jl">${past.map(jRowPg).join("")}</div>`:""}</section>`;
  h+=`<section class="card"><h3>Uwagi ogólne</h3><p style="margin:6px 0 0;white-space:pre-wrap">${k.uwagi?esc(k.uwagi):`<span class="small muted">Brak.</span>`}</p></section>`;
  h+=`<section class="card"><h3>Dostępność</h3>`;
  if(!k.dostepnosc)h+=`<p class="small muted">Dostępność nieznana.</p>`;
  else h+=`<table class="mini" style="margin-top:6px">${DNI.map((n,i)=>{const w=k.dostepnosc[String(i)]||[];return `<tr class="${w.length?"":"todo"}"><td style="width:110px">${n}</td><td>${w.length?w.map(wtxt).join(", "):"—"}</td></tr>`}).join("")}</table>`;
  const ex=(k.wyjatki||[]).filter(e=>e.do>=today()).sort((a,b)=>a.od.localeCompare(b.od));
  if(ex.length)h+=`<p class="lbl" style="margin:10px 0 2px">Wyjątki</p><table class="mini">${ex.map(e=>`<tr><td style="width:110px" class="num">${fd(e.od)}${e.do!==e.od?"–"+fd(e.do):""}</td><td>${e.okna&&e.okna.length?e.okna.map(wtxt).join(", "):"niedostępny"}</td></tr>`).join("")}</table>`;
  return h+`</section>`}

/* ---------------------------------------------------------- rejestr OSK Kowalik */
function pgRejHtml(){const ym=rejMies(true),R=rejDane(ym,true);
  return `<section class="card rejcard"><div class="sec-h noprint"><b>Rejestr godzin – OSK Kowalik</b><div class="row"><button class="btn sm" data-act="rejNav" data-n="-1" aria-label="Poprzedni miesiąc">‹</button><b class="num">${MIES[R.m-1]} ${R.y}</b><button class="btn sm" data-act="rejNav" data-n="1" aria-label="Następny miesiąc">›</button></div></div>
  <p class="small muted noprint">Jazdy odbyte kursantów OSK Kowalik (także dodatkowe). Bez odwołanych i nieodbytych.</p>${rejKartaHtml(R)}
  <div class="row noprint" style="margin-top:10px"><button class="btn pri" data-act="rejPdf">Pobierz PDF</button></div></section>`}

/* ---------------------------------------------------------- ekran */
function loginHtml(){return `<section class="card"><h3>Logowanie</h3><p class="small muted">Podgląd grafiku i kursantów OSK Kowalik – tylko do odczytu. Zaloguj się adresem e-mail i hasłem otrzymanym od instruktora.</p>
  ${S.pgErr?`<div class="banner" role="alert">${esc(S.pgErr)}</div>`:""}
  <form id="pglogin" class="grid2" style="margin-top:10px" autocomplete="on"><label class="field"><span class="lbl">E-mail</span><input type="email" id="pg-mail" autocomplete="username" required></label>
  <label class="field"><span class="lbl">Hasło</span><input type="password" id="pg-pass" autocomplete="current-password" required></label>
  <div class="row"><button class="btn pri" type="submit">Zaloguj</button></div></form></section>`}
const pgWer=()=>`<p class="pgver num noprint">wersja ${esc(BUILD)}</p>`; // P-056
function render(){const top=document.getElementById("topbar"),v=document.getElementById("view");if(!top||!v)return;
  if(S.pgUser===undefined){v.innerHTML=`<div class="empty">Wczytuję…</div>`;return}
  if(!S.pgUser){top.innerHTML=`<div class="tt"><h1>Podgląd</h1><span class="sub">OSK Kowalik</span></div>`;top.insertAdjacentHTML("beforeend",motywBtn());v.innerHTML=loginHtml()+pgWer();return}
  const k=S.view==="karta"&&S.K[S.pk];
  top.innerHTML=(k?`<button class="iconbtn" data-act="tab" data-v="kursanci" aria-label="Wróć do listy kursantów">‹</button><div class="tt"><h1>${esc(k.etykieta)}</h1><span class="sub">${esc(KAT[k.kategoria]||"")}</span></div>`
    :`<div class="tt"><h1>Podgląd</h1><span class="sub">OSK Kowalik · tylko odczyt</span></div>`)+`<button class="iconbtn txt" data-act="wyloguj">Wyloguj</button>`+motywBtn();
  let h=`<div class="seg pgnav noprint" role="tablist">${[["tydzien","Tydzień"],["kursanci","Kursanci"],["rejestr","Rejestr"]].map(([x,t])=>`<button data-act="tab" data-v="${x}" aria-pressed="${S.view===x||(x==="kursanci"&&S.view==="karta")}">${t}</button>`).join("")}</div>`;
  if(S.pgErr)h+=`<div class="banner" role="alert">${esc(S.pgErr)}</div>`;
  else if(!S.pgGot.j||!S.pgGot.k)h+=`<div class="empty">Wczytuję dane…</div>`;
  else if(S.view==="tydzien")h+=pgTydHtml();
  else if(S.view==="rejestr")h+=pgRejHtml();
  else if(k)h+=pgKartaHtml(k);
  else h+=pgKursanciHtml();
  if(window.pgFb&&window.pgFb.srodowisko==="test")h+=`<section class="card noprint" style="margin-top:16px"><h3>Test reguł (tylko wersja testowa)</h3><button class="btn" data-act="testBlokad">Sprawdź blokady</button>${S.tb?`<ul class="small">${S.tb.map(([n,ok])=>`<li>${ok?"✔":"✘ BŁĄD"} – ${esc(n)}</li>`).join("")}</ul><p class="small"><b>${S.tb.every(x=>x[1])?"Wszystko OK – reguły działają.":"Coś nie tak – zgłoś Pawłowi."}</b></p>`:""}</section>`;
  v.innerHTML=h+pgWer()}

const PA={
  motyw(){motywUstaw(ciemny()?"light":"dark")}, // P-049
  tab(el){S.view=el.dataset.v;S.pj=null;render();window.scrollTo(0,0)},
  pk(el){S.pk=el.dataset.id;S.view="karta";render();window.scrollTo(0,0)},
  pj(el){S.pj=S.pj===el.dataset.id?null:el.dataset.id;render();document.querySelector(".pgdet")?.scrollIntoView({block:"nearest"})},
  pjClose(){S.pj=null;render()},
  tydNav(el){const n=+el.dataset.n;S.week=n?addD(S.week,n):monday(today());S.pj=null;render()},
  tydPdf(){const mon=S.week;pdfZapisz(()=>pgTydCanvas(mon),`karta-tygodnia-osk-kowalik-${mon}.pdf`,"pr-tyd",true)},
  rejNav(el){const[y,m]=rejMies(true).split("-").map(Number),d=new Date(y,m-1+(+el.dataset.n),1);S.rejKM=d.getFullYear()+"-"+pad(d.getMonth()+1);render()},
  rejPdf(){const ym=rejMies(true),R=rejDane(ym,true);pdfZapisz(()=>rejCanvas(R),`rejestr-godzin-osk-kowalik-${ym}.pdf`,"pr-rej",false)},
  wyloguj(){window.pgFb&&window.pgFb.logout()},
  async testBlokad(){S.tb=null;render();S.tb=await window.pgFb.testBlokad();render()}
};
let lastTap=0;
document.addEventListener("click",e=>{const el=e.target.closest("[data-act]");if(!el)return;const f=PA[el.dataset.act];if(!f)return;e.preventDefault();
  const now=e.timeStamp||performance.now();if(e.detail>1||now-lastTap<450)return;lastTap=now;f(el,e)});
document.addEventListener("submit",e=>{if(e.target.id!=="pglogin")return;e.preventDefault();
  const m=document.getElementById("pg-mail").value.trim(),p=document.getElementById("pg-pass").value;S.pgErr=null;
  window.pgFb.login(m,p).catch(er=>{const c=String(er&&er.code||"");S.pgErr=c.includes("invalid")||c.includes("wrong-password")||c.includes("user-not-found")?"Nieprawidłowy e-mail lub hasło.":c.includes("too-many")?"Zbyt wiele prób – spróbuj za kilka minut.":c.includes("network")?"Brak połączenia z internetem.":"Nie udało się zalogować ("+c+").";render()})});

let un=[];
let pgW0=null;addEventListener("resize",()=>{const w=pgWaski();if(w!==pgW0){pgW0=w;render()}});
function start(){const fb=window.pgFb;
  fb.onUser(u=>{un.forEach(f=>{try{f()}catch(e){}});un=[];S.K={};S.J={};S.pgGot={j:false,k:false};S.pk=null;S.pj=null;S.view="tydzien";S.pgUser=u;S.pgErr=null;
    if(u){S.week=monday(today());const fail=e=>{S.pgErr=String(e&&e.code||"").includes("permission")?"To konto nie ma dostępu do podglądu. Skontaktuj się z instruktorem.":"Błąd połączenia z bazą ("+(e&&e.code||e)+"). Odśwież stronę.";render()};
      un.push(fb.listen("pg_jazdy",docs=>{const m={};docs.forEach(d=>m[d.id]=d);S.J=m;S.pgGot.j=true;render()},fail));
      un.push(fb.listen("pg_kursanci",docs=>{const m={};docs.forEach(d=>m[d.id]=Object.assign({},d,{osk_kowalik:true}));S.K=m;S.pgGot.k=true;render()},fail))}
    render()})}
if(window.pgFb)start();else addEventListener("pg-fb",start,{once:true});
motywOdswiez();render();
