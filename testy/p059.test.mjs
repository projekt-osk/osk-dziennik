// P-059: podgląd – strzałki tygodnia w tym samym miejscu po zmianie.
import assert from "node:assert/strict";
import { przypadek, start, strona, klik, zrzut, bledyStrony } from "./srodowisko.mjs";
await przypadek("P-059: strzałki tygodnia nie zmieniają położenia (telefon, tablet)", async () => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  const P = strona();
  await P.route("**/podglad/fb-podglad.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: `
    window.pgFb={srodowisko:"prod",onUser:(f)=>setTimeout(()=>f({uid:"p"})),login:async()=>{},logout:async()=>{},listen:(c,ok)=>{setTimeout(()=>ok([]));return()=>{}}};dispatchEvent(new Event("pg-fb"));` }));
  await P.goto("https://osk.test/podglad/index.html"); await P.waitForSelector(".tyd");
  const N = (n) => `[data-act="tydNav"][data-n="${n}"]`;
  const poz = () => P.evaluate(() => { window.scrollTo(0, 0); return [...document.querySelectorAll('[data-act="tydNav"]')].map((b) => { const r = b.getBoundingClientRect(); return [r.x, r.y, r.width].map(Math.round); }); });
  for (const w of [320, 360, 412, 700, 1280]) {
    await P.setViewportSize({ width: w, height: 800 }); await P.waitForTimeout(300);
    const p0 = await poz(); assert.equal(p0.length, 3); assert.equal(new Set(p0.map((x) => x[1])).size, 1, "jeden wiersz " + w);
    assert.equal(await P.isDisabled(N(0)), true);
    for (let i = 0; i < 6; i++) { await klik(N(7)); assert.deepEqual(await poz(), p0, `szer. ${w}, tydzień +${i + 1}`); }
    if (w === 360 && process.env.OSK_PODGLAD) await zrzut("p059");
    assert.equal(await P.isDisabled(N(0)), false); await klik(N(0)); assert.deepEqual(await poz(), p0);
    await klik(N(-7)); assert.deepEqual(await poz(), p0); await klik(N(0));
    assert.ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "przewijanie " + w);
  }
  assert.deepEqual(bledyStrony(), []);
});
