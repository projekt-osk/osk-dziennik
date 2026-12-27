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
