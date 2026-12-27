// P-049: przełącznik motywu jasny/ciemny (jak w demo) – każdy ekran, pamiętany, nie kasuje wpisu, działa w Podglądzie.
import assert from "node:assert/strict";
import { przypadek, start, zakladka, klik, strona, zrzut, pauza } from "./srodowisko.mjs";
const mot = () => strona().evaluate(() => [document.documentElement.dataset.theme || "", localStorage.getItem("osk-motyw"), getComputedStyle(document.body).backgroundColor].join("|"));
const miesci = () => strona().evaluate(() => { const h = document.querySelector("#topbar h1"); return document.documentElement.scrollWidth <= innerWidth && h.scrollWidth <= h.clientWidth && document.querySelectorAll(".motyw").length === 1; });

for (const ekran of ["telefon", "tablet"]) await przypadek("P-049: motyw – " + ekran, async () => {
  await start({ data: "2026-11-25T10:00", ekran });
  const jasny = (await mot()).split("|")[2];
  await klik(".motyw");
  let m = (await mot()).split("|"); assert.deepEqual(m.slice(0, 2), ["dark", "dark"]); assert.notEqual(m[2], jasny);
  for (const w of ["dzis", "grafik", "kursanci", "ustawienia"]) { await zakladka(w); assert.ok(await miesci(), w); await zrzut(`p049-${ekran}-${w}`); }
  await zakladka("kursanci"); await klik('[data-act="openK"][data-id="ID_002"]'); assert.ok(await miesci(), "karta"); await zrzut(`p049-${ekran}-karta`);
  await strona().reload(); await pauza(800);
  assert.equal((await mot()).split("|")[0], "dark", "po odświeżeniu");
  await zakladka("kursanci"); await klik('[data-act="newK"]'); await strona().fill("#nk-im", "Ewa"); await klik(".motyw");
  assert.equal(await strona().inputValue("#nk-im"), "Ewa"); assert.match(await mot(), /^light\|light/);
  await zakladka("dzis"); await klik('[data-act="pv"][data-v="2"]'); await klik(".motyw"); assert.match(await mot(), /^dark/, "w Podglądzie");
});

await przypadek("P-049: motyw na stronie przełożonej – logowanie, zakładki, pamięć, wpis zostaje", async () => {
  await start({ data: "2026-12-18T10:00", ekran: "telefon" });
  const P = strona();
  await P.evaluate(() => localStorage.removeItem("osk-motyw"));
  await P.route("**/podglad/fb-podglad.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: `
    let cb;const D={pg_jazdy:{J_1:{data:"2026-12-16",od:600,do:720,h:2,status:"odbyta",rodzaj:"OK",kursant:"OK_1",etykieta:"Ola Ab"}},
      pg_kursanci:{OK_1:{id:"OK_1",etykieta:"Ola Ab",kategoria:"OK",status:"OK",godziny:{saldo:2,limit:null},doPoprawy:[],wyjatki:[]}}};
    window.pgFb={srodowisko:"prod",onUser:(f)=>{cb=f;setTimeout(()=>f(null))},login:async()=>cb({uid:"p"}),logout:async()=>cb(null),
      listen:(c,ok)=>{setTimeout(()=>ok(Object.entries(D[c]).map(([id,d])=>({id,...d}))));return()=>{}}};
    dispatchEvent(new Event("pg-fb"));` }));
  await P.goto("https://osk.test/podglad/index.html"); await P.waitForSelector("#pg-mail");
  await P.fill("#pg-mail", "a@b.pl"); await P.fill("#pg-pass", "x"); await klik(".motyw");
  assert.match(await mot(), /^dark\|dark/); assert.equal(await P.inputValue("#pg-mail"), "a@b.pl");
  await klik('#pglogin [type="submit"]'); await P.waitForSelector(".pglist, .tyd");
  for (const w of ["tydzien", "kursanci", "rejestr"]) { await klik(`[data-act="tab"][data-v="${w}"]`); assert.ok(await miesci(), w); await zrzut("p049-pg-" + w); }
  await P.evaluate(() => dispatchEvent(new Event("beforeprint"))); assert.match(await mot(), /^light\|dark/, "druk jasny");
  await P.evaluate(() => dispatchEvent(new Event("afterprint"))); assert.match(await mot(), /^dark/);
  await P.reload(); await P.waitForSelector("#pg-mail"); assert.match(await mot(), /^dark/);
  await klik(".motyw"); assert.match(await mot(), /^light\|light/);
});
