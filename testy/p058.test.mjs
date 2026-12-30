// P-058: godziny wcześniejsze nowego kursanta domyślnie u innego instruktora; stały→OK/OL zmienia rodzaj jazd.
import assert from "node:assert/strict";
import { przypadek, start, zakladka, klik, wpisz, wybierz, stanSerwera, saldo, strona, tekst, pauza, zrzut } from "./srodowisko.mjs";
const nowy = async (im, kat, h, mnie) => {
  await zakladka("kursanci"); await klik('[data-act="newK"]');
  await wpisz("#nk-im", im); await wpisz("#nk-lit", "Te"); await wpisz("#nk-h", h);
  assert.equal(await strona().isChecked("#nk-mnie"), false, "domyślnie odznaczone");
  if (mnie) await strona().check("#nk-mnie");
  await wybierz("#nk-kat", kat); assert.equal(await strona().isChecked("#nk-mnie"), !!mnie, "stan po zmianie kategorii");
  if (process.env.OSK_PODGLAD && im === "Ala") { await strona().locator("#nk-mnie").scrollIntoViewIfNeeded(); await strona().evaluate(() => scrollBy(0, 250)); await zrzut("p058"); };
  await klik('[data-act="saveNewK"]'); await klik('[data-act="ktab"][data-v="dane"]');
  return Object.values(stanSerwera().kursanci).find((x) => x.imie === im);
};
await przypadek("P-058: nowy kursant – godziny bez zaznaczenia i z zaznaczeniem, OK i stały", async () => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  let k = await nowy("Ala", "OK", "4.25");
  assert.equal(k.saldo_przed, 0); assert.deepEqual(k.jazdy_inni, [{ id: 1, h: 4.25 }]);
  assert.match(await tekst(".hero-n"), /^0\s/); assert.match(await tekst("#view"), /u innego instruktora 4,25 h/);
  k = await nowy("Ola", "OK", "4", true);
  assert.equal(k.saldo_przed, 4); assert.ok(!("jazdy_inni" in k)); assert.match(await tekst(".hero-n"), /^4\s/);
  k = await nowy("Hela", "staly", "10");
  assert.deepEqual(k.jazdy_inni, [{ id: 1, h: 10 }]); assert.equal(saldo(k.id), 10); assert.equal(k.status, "w_trakcie"); assert.match(await tekst(".hero-n"), /^10/);
  k = await nowy("Iza", "staly", "30"); assert.equal(k.status, "ukonczony");
  k = await nowy("Zoe", "OL", "0"); assert.ok(!("jazdy_inni" in k)); assert.equal(k.saldo_przed, 0);
});
await przypadek("P-058: stały→OK zmienia „kurs” na „OK” (dodatkowa bez zmian), saldo to samo, przełożona widzi OK", async () => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  await strona().evaluate(() => {
    const j = (id, data, rodzaj, status) => { S.J[id] = { id, data, od: 480, do: 600, h: 2, kursant: "ID_002", rodzaj, status, uwagi: "" }; put("jazdy", id, S.J[id]); };
    j("J_0951", "2026-12-20", "kurs", "odbyta"); j("J_0952", "2027-01-05", "kurs", "zaplanowana"); j("J_0953", "2026-12-21", "dodatkowa", "odbyta");
    saveK(S.K.ID_002, (c) => { c.osk_kowalik = true; });
  });
  await zakladka("kursanci"); await klik('[data-act="openK"][data-id="ID_002"]'); await klik('[data-act="toggleKset"]');
  const s0 = saldo("ID_002"); await wybierz('[data-ch="kst"]', "OK"); await pauza(1500);
  const s = stanSerwera();
  assert.equal(s.jazdy.J_0951.rodzaj, "OK"); assert.equal(s.jazdy.J_0952.rodzaj, "OK"); assert.equal(s.jazdy.J_0953.rodzaj, "dodatkowa");
  assert.equal(s.pg_jazdy.J_0951.rodzaj, "OK"); assert.equal(saldo("ID_002"), s0); assert.equal(s.kursanci.ID_002.kategoria, "OK");
  assert.ok(!Object.values(s.jazdy).some((j) => j.kursant === "ID_002" && j.rodzaj === "kurs"));
  assert.ok(Object.values(s.jazdy).some((j) => j.kursant !== "ID_002" && j.rodzaj === "kurs"), "inni bez zmian");
});
