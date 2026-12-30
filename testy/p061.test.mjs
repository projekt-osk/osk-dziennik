// P-061: Tryb jazdy – zwijanie kategorii (domyślnie zwinięte Jezdnie), punkty ukryte (dane zostają).
import assert from "node:assert/strict";
import { przypadek, start, klik, strona, stanSerwera, pauza, zrzut, bledyStrony, tekst } from "./srodowisko.mjs";
const UM = "5.6c 5.8c 5.9c 6.1c 7.1c 1.1o 1.2o 1.3o 1.4o 1.5o 1.8o 1.9o 2.1o 2.2o 2.3o 2.4o 3.1o 3.2o 3.3o 4.1o 4.4o 5.1o 5.2o 5.4o 5.5o".split(" ").map((x) => ({ nr: x.slice(0, -1), nazwa: "Punkt " + x.slice(0, -1), sekcja: x.endsWith("c") ? "cwiczenia" : "obserwacje" }));
const przygotuj = async (ozn = {}) => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  await strona().evaluate(([UM, ozn]) => {
    S.META = { ...S.META, slowniki: { ...S.META.slowniki, umiejetnosci: UM } }; put("ustawienia", "meta", S.META);
    const j = (id, data, status) => { S.J[id] = { id, data, od: 480, do: 600, h: 2, kursant: "ID_001", rodzaj: "kurs", status, uwagi: "" }; put("jazdy", id, S.J[id]); };
    j("J_0901", "2026-12-20", "odbyta"); j("J_0902", "2026-12-30", "zaplanowana");
    saveK(S.K.ID_001, (c) => { c.oznaczenia = ozn; });
  }, [UM, ozn]);
  await pauza(400); await strona().evaluate(() => A.openK({ dataset: { id: "ID_001", tab: "tryb", j: "J_0902" } })); await pauza(300);
};
const nry = () => strona().evaluate(() => [...document.querySelectorAll(".sr .nr")].map((x) => x.textContent));
const zw = () => strona().evaluate(() => [...document.querySelectorAll(".sg")].map((b) => b.dataset.g + (b.getAttribute("aria-expanded") === "true" ? "+" : "-")).join(" "));
const tab = (v) => klik(`[data-act="tf"][data-v="${v}"]`), sg = (g) => klik(`[data-act="sgTog"][data-g="${g}"]`);

await przypadek("P-061: domyślnie zwinięte tylko Jezdnie; rozwijanie, pamięć osobno dla zakładek, licznik, wyszukiwanie", async () => {
  await przygotuj();
  assert.equal(await zw(), "5+ 6+ 7+");
  await tab("ob"); assert.equal(await zw(), "1+ 2+ 3- 4+ 5+");
  assert.deepEqual(await nry(), ["1.1", "1.3", "1.5", "1.9", "2.1", "2.2", "2.3", "4.1", "4.4", "5.1", "5.2", "5.5"]);
  if (process.env.OSK_PODGLAD) { await strona().locator('.sg[data-g="2"]').scrollIntoViewIfNeeded(); await strona().evaluate(() => scrollBy(0, 350)); await zrzut("p061"); }
  await sg(3); assert.ok((await nry()).includes("3.2")); await klik('[data-act="tmark"][data-nr="3.2"][data-v="X"]');
  await sg(3); assert.match(await tekst('.sg[data-g="3"]'), /3 · zaznaczono 1/);
  await sg(5); assert.equal(await zw(), "1+ 2+ 3- 4+ 5-");
  await tab("cw"); assert.equal(await zw(), "5+ 6+ 7+", "Manewry w Ćwiczeniach niezależnie");
  await tab("mark"); assert.deepEqual(await nry(), ["3.2"]);
  await tab("ob"); assert.equal(await zw(), "1+ 2+ 3- 4+ 5-", "stan pamiętany");
  await strona().fill("#tq", "3."); await pauza(300); assert.deepEqual(await nry(), ["3.1", "3.2", "3.3"], "wyszukiwanie mimo zwinięcia");
  await strona().fill("#tq", "5.4"); await pauza(300); assert.deepEqual(await nry(), []);
  assert.deepEqual(bledyStrony(), []);
});
await przypadek("P-061: ukryty punkt „do poprawy” dalej widoczny i do odznaczenia; dane i historia zostają", async () => {
  await przygotuj({ "1.2": [["J_0901", "X", "stary błąd"]], "1.8": [["J_0901", "V"]] });
  await tab("ob"); let n = await nry(); assert.ok(n.includes("1.2") && !n.includes("1.8") && !n.includes("1.4"));
  await tab("pop"); assert.deepEqual(await nry(), ["1.2"]); await klik('[data-act="tmark"][data-nr="1.2"][data-v="V"]'); await pauza(500);
  assert.deepEqual(await nry(), []);
  const o = stanSerwera().kursanci.ID_001.oznaczenia; assert.deepEqual(o["1.2"], [["J_0901", "X", "stary błąd"], ["J_0902", "V"]]); assert.deepEqual(o["1.8"], [["J_0901", "V"]]);
  await strona().evaluate(() => { S.view = "karta"; }); await klik('[data-act="ktab"][data-v="umiej"]'); await pauza(300);
  const t = await strona().evaluate(() => umiejHtml(S.K.ID_001).replace(/<[^>]+>/g, "|"));
  assert.ok(t.includes("|1.2|") && t.includes("|1.8|") && !t.includes("|1.4|") && !t.includes("|5.4|"));
  assert.deepEqual(bledyStrony(), []);
});
