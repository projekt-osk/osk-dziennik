// P-053: Tryb jazdy startuje od „Ćwiczenia”; komentarz przy ✕ widoczny na kolejnej jeździe w „Do poprawy”.
import assert from "node:assert/strict";
import { przypadek, start, klik, strona, tekst, stanSerwera, pauza, zakladka, zrzut } from "./srodowisko.mjs";
const przygotuj = async () => {
  await start({ data: "2026-11-25T10:00" });
  await strona().evaluate(() => {
    Object.values(S.J).filter((j) => j.kursant === "ID_001").forEach((j) => { delete S.J[j.id]; rm("jazdy", j.id); });
    const j = (id, data, status) => { S.J[id] = { id, data, od: 480, do: 600, h: 2, kursant: "ID_001", rodzaj: "kurs", status, uwagi: "" }; put("jazdy", id, S.J[id]); };
    j("J_0801", "2026-11-20", "odbyta"); j("J_0802", "2026-11-25", "zaplanowana"); j("J_0803", "2026-11-27", "zaplanowana");
    saveK(S.K.ID_001, (c) => { c.oznaczenia = {}; });
  });
  await pauza(400);
  const nr = await strona().evaluate(() => ["cwiczenia", "obserwacje"].flatMap((s) => S.META.slowniki.umiejetnosci.filter((u) => u.sekcja === s && !UKRYTE.has(u.nr)).slice(0, 2).map((u) => u.nr)));
  return nr; // [cw1, cw2, ob1, ob2]
};
const tryb = (id) => strona().evaluate((i) => (document.activeElement?.blur(), A.openK({ dataset: { id: "ID_001", tab: "tryb", j: i } })), id);
const X = (nr, v = "X") => `[data-act="tmark"][data-nr="${nr}"][data-v="${v}"]`, pole = (nr) => `[data-in="tkom"][data-nr="${nr}"]`;
const ozn = () => stanSerwera().kursanci.ID_001.oznaczenia, akt = () => tekst('[data-act="tf"][aria-pressed="true"]');

await przypadek("P-053: komentarz do ✕ w ćwiczeniu i obserwacji → kolejna jazda, „Do poprawy”", async () => {
  const [c1, c2, o1] = await przygotuj();
  await tryb("J_0801"); assert.equal(await strona().locator(".komt").count(), 0);
  await klik(X(c1)); assert.equal(await strona().locator(".komt").count(), 1);
  await strona().click(pole(c1)); await strona().keyboard.type("za późno <b>sprzęgło</b>", { delay: 40 });
  // od razu kolejny ✕ – kliknięcie nie ginie, komentarz zostaje
  await strona().click(X(c2), { delay: 90 }); await pauza(700);
  assert.deepEqual(ozn()[c1], [["J_0801", "X", "za późno <b>sprzęgło</b>"]]); assert.deepEqual(ozn()[c2], [["J_0801", "X"]]);
  assert.equal(await strona().inputValue(pole(c1)), "za późno <b>sprzęgło</b>");
  if (process.env.OSK_PODGLAD) await zrzut("p053-wpis");
  await klik('[data-act="tf"][data-v="ob"]'); await klik(X(o1)); await strona().fill(pole(o1), "nie patrzy w lusterko"); await pauza(700);
  await tryb("J_0802"); assert.match(await akt(), /Ćwiczenia/); assert.equal(await strona().locator(".kom").count(), 0);
  await klik('[data-act="tf"][data-v="pop"]');
  const t = await strona().locator(".kom").allInnerTexts();
  assert.deepEqual(t.sort(), ["20.11 nie patrzy w lusterko", "20.11 za późno <b>sprzęgło</b>"]);
  if (process.env.OSK_PODGLAD) await zrzut("p053-do-poprawy");
  // ✕ znowu: drugi komentarz; na trzeciej jeździe oba, po ✓ znikają
  await klik(X(c1)); await strona().fill(pole(c1), "już lepiej"); await pauza(700);
  await tryb("J_0803"); await klik('[data-act="tf"][data-v="pop"]');
  assert.match((await strona().locator(".kom").allInnerTexts()).join("|"), /25\.11 już lepiej\|20\.11 za późno/);
  await tryb("J_0802"); await klik(X(c1, "V")); await tryb("J_0803"); await klik('[data-act="tf"][data-v="pop"]');
  assert.deepEqual(await strona().locator(".kom").allInnerTexts(), ["20.11 nie patrzy w lusterko"]);
});
await przypadek("P-053: szybkie wyjście z karty, wyczyszczenie, odznaczenie; kursant spoza OSK Kowalik nie trafia do podglądu", async () => {
  const [c1] = await przygotuj();
  await tryb("J_0802"); await klik(X(c1)); await strona().fill(pole(c1), "szybko"); await zakladka("dzis"); await pauza(700);
  assert.deepEqual(ozn()[c1], [["J_0802", "X", "szybko"]]);
  await tryb("J_0802"); await strona().fill(pole(c1), "szybko, dwa"); await klik('[data-act="tfinish"]'); await pauza(700);
  assert.deepEqual(ozn()[c1], [["J_0802", "X", "szybko, dwa"]]); assert.equal(stanSerwera().jazdy.J_0802.status, "odbyta");
  await pauza(2000); assert.ok(!JSON.stringify(stanSerwera().pg_kursanci || {}).includes("szybko"));
  await strona().fill(pole(c1), ""); await pauza(700); assert.deepEqual(ozn()[c1], [["J_0802", "X"]]);
  await klik(X(c1)); assert.equal(ozn()[c1], undefined); assert.equal(await strona().locator(".komt").count(), 0);
});
