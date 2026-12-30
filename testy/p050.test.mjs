// P-050: jazdy i godziny z połówkami – lista czasu 1/1,5/2/2,5/3 h + wpis ręczny, kursant z 7,5 h na start, generator z niepełną końcówką.
import assert from "node:assert/strict";
import { przypadek, start, zakladka, klik, wpisz, wybierz, stanSerwera, saldo, strona, tekst, zrzut } from "./srodowisko.mjs";

await przypadek("P-050: nowy kursant z 7,5 h i jazda 1,5 h – zapis, saldo, edycja", async () => {
  await start({ data: "2026-11-25T10:00" });
  await zakladka("kursanci");
  await klik('[data-act="newK"]');
  await wpisz("#nk-im", "Ala"); await wpisz("#nk-lit", "Te"); await wpisz("#nk-h", "7.5"); await strona().check("#nk-mnie");
  await klik('[data-act="saveNewK"]');
  const k = Object.values(stanSerwera().kursanci).find((x) => x.imie === "Ala");
  assert.equal(k.saldo_przed, 7.5);
  await klik('[data-act="ktab"][data-v="dane"]');
  assert.match(await tekst(".hero-n"), /^7,5/);
  await klik('.iconbtn.pri[data-act="newJ"]');
  await wpisz("#d-d", "2026-11-28"); await wybierz("#d-od", 600);
  assert.equal(await strona().isVisible("#d-hr"), false);
  await wybierz("#d-h", "r"); await wpisz("#d-hr", "1,3");
  assert.equal(await strona().isDisabled("#d-save"), true);
  await wpisz("#d-hr", "1,5");
  assert.equal(await tekst("#d-end"), "11:30");
  if (process.env.OSK_PODGLAD) await zrzut("p050-arkusz");
  await klik("#d-save");
  let j = Object.values(stanSerwera().jazdy).find((x) => x.kursant === k.id);
  assert.deepEqual([j.h, j.od, j.do], [1.5, 600, 690]);
  // edycja: pole ręczne z wartością, zmiana statusu bez zmiany czasu, potem 2 h z listy
  await strona().evaluate((id) => openSheet(clone(S.J[id])), j.id);
  assert.equal(await strona().inputValue("#d-h"), "1.5");
  assert.equal(await strona().isVisible("#d-hr"), false);
  await wybierz("#d-h", 2.5); assert.equal(await tekst("#d-end"), "12:30");
  await wybierz("#d-h", "r"); await wpisz("#d-hr", "3,5"); assert.equal(await tekst("#d-end"), "13:30");
  await wybierz("#d-h", 1.5); assert.equal(await tekst("#d-end"), "11:30");
  await klik('[data-act="quick"][data-s="odbyta"]');
  assert.equal(saldo(k.id), 9);
  assert.match(await tekst(".hero-n"), /^9 /);
  await strona().evaluate((id) => openSheet(clone(S.J[id])), j.id);
  await wybierz("#d-h", 2); await klik("#d-save");
  j = stanSerwera().jazdy[j.id]; assert.deepEqual([j.h, j.do], [2, 720]);
  assert.match(await tekst(".hero-n"), /^9,5/);
});

await przypadek("P-050: gotówka za 1,5 h, kolizja z jazdą połówkową", async () => {
  await start({ data: "2026-11-25T10:00" });
  const r = await strona().evaluate(() => {
    S.INST = { ...S.INST, stawka: 80 };
    openSheet({ ...newDraft({ k: "ID_001", data: "2026-11-28" }), rodzaj: "dodatkowa", platnosc: "gotowka", kwota: "160" });
    return S.J.J_0900 = { id: "J_0900", data: "2026-11-28", od: 600, do: 690, h: 1.5, kursant: "ID_002", rodzaj: "kurs", status: "zaplanowana", uwagi: "" };
  });
  assert.equal(r.h, 1.5);
  await wybierz("#d-h", "r"); await wpisz("#d-hr", "1.5");
  assert.equal(await strona().inputValue("#d-kw"), "120");
  await wybierz("#d-od", 675); assert.match(await tekst("#d-save"), /Kolizja/);
  await wybierz("#d-od", 690); assert.doesNotMatch(await tekst("#d-save"), /Kolizja/);
});

await przypadek("P-050: generator domyka kurs z połówką i nie przekracza 30 h", async () => {
  await start({ data: "2026-11-25T10:00" });
  const w = await strona().evaluate(() => {
    const wyn = {}, tydz = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [String(i), i < 5 ? [[360, 1200]] : []]));
    const wzor = clone(S.K.ID_001); S.J = {};
    for (const rem of [0.25, 0.5, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4.5, 6.25, 6.5]) {
      S.K = { ID_001: { ...clone(wzor), aktywny: true, kategoria: "staly", status: "w_trakcie", saldo_przed: 30 - rem, jazdy_inni: [], dostepnosc: tydz, wyjatki: [] } };
      wyn[rem] = generuj("2026-12-07", "2026-12-20").created.map((j) => j.h);
    }
    return wyn;
  });
  for (const [rem, l] of Object.entries(w)) assert.equal(l.reduce((a, b) => a + b, 0), +rem, `zostało ${rem}: ${JSON.stringify(l)}`);
});

await przypadek("P-050: ćwiartki – czas 1,25 h i godziny kursanta (wcześniej, inny instruktor, na start)", async () => {
  await start({ data: "2026-11-25T10:00" });
  await zakladka("kursanci");
  await klik('[data-act="newK"]');
  await wpisz("#nk-im", "Ola"); await wpisz("#nk-lit", "Te"); await wpisz("#nk-h", "7.25"); await strona().check("#nk-mnie");
  await klik('[data-act="saveNewK"]');
  const id = Object.values(stanSerwera().kursanci).find((x) => x.imie === "Ola").id;
  assert.equal(saldo(id), 7.25);
  await klik('[data-act="ktab"][data-v="dane"]');
  await klik('[data-act="toggleKset"]');
  await wpisz("#kwcz", "6.75"); await klik('[data-act="wczSave"]'); await klik('[data-act="wczSave"]');
  assert.equal(saldo(id), 6.75);
  await wpisz("#iih", "1.25"); await klik('[data-act="iiSave"]');
  assert.equal(saldo(id), 8);
  await klik('.iconbtn.pri[data-act="newJ"]');
  await wpisz("#d-d", "2026-11-28"); await wybierz("#d-od", 615);
  await wybierz("#d-h", "r"); await wpisz("#d-hr", "1,3"); assert.equal(await strona().isDisabled("#d-save"), true);
  await wpisz("#d-hr", "1,25"); assert.equal(await tekst("#d-end"), "11:30");
  await wybierz("#d-s", "odbyta"); await klik("#d-save");
  const j = Object.values(stanSerwera().jazdy).find((x) => x.kursant === id);
  assert.deepEqual([j.h, j.do], [1.25, 690]);
  assert.match(await tekst(".hero-n"), /^9,25/);
});
