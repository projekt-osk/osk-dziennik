// P-044: bug nowego kursanta (zmiana kategorii), kategoria OK (ID, rodzaje, saldo, OL↔OK), losowanie zad. 1.
import assert from "node:assert/strict";
import { przypadek, start, zakladka, klik, wpisz, wybierz, stanSerwera, saldo, strona, tekst } from "./srodowisko.mjs";

await przypadek("P-044: zmiana kategorii w „Nowy kursant” nie kasuje pól; OK_001, status OK", async () => {
  await start({ data: "2026-12-18T10:00", ekran: "telefon" });
  await zakladka("kursanci");
  await klik('[data-act="newK"]');
  await wpisz("#nk-im", "Ola");
  await wpisz("#nk-lit", "Ab");
  await wpisz("#nk-h", "4");
  await wybierz("#nk-kat", "OK");
  assert.equal(await strona().inputValue("#nk-im"), "Ola");
  assert.equal(await strona().inputValue("#nk-lit"), "Ab");
  assert.equal(await strona().inputValue("#nk-h"), "4");
  await klik('[data-act="saveNewK"]');
  const s = stanSerwera();
  const k = s.kursanci.OK_001;
  assert.ok(k, "brak OK_001");
  assert.equal(k.kategoria, "OK"); assert.equal(k.status, "OK"); assert.equal(k.saldo_przed, 0); assert.deepEqual(k.jazdy_inni, [{ id: 1, h: 4 }]); // P-058
  assert.equal(s.ustawienia.meta.nastepne_id.OK, 2);
});

await przypadek("P-044: OK – rodzaje, saldo bez limitu, OL↔OK zmienia rodzaj jazd, OK→stały", async () => {
  await start({ data: "2026-12-18T10:00", ekran: "telefon" });
  const r = await strona().evaluate(() => {
    const k = { ...S.K.OL_001, id: "OK_009", kategoria: "OK", status: "OK" };
    S.K.OK_009 = k; put("kursanci", "OK_009", k);
    const j = { id: "J_9001", data: "2026-12-10", od: 480, do: 600, h: 2, kursant: "OK_009", rodzaj: "OK", status: "odbyta", uwagi: "" };
    S.J.J_9001 = j; put("jazdy", "J_9001", j);
    const j2 = { id: "J_9002", data: "2026-12-11", od: 480, do: 1080, h: 10, kursant: "OK_009", rodzaj: "OK", status: "odbyta", uwagi: "" };
    S.J.J_9002 = j2; put("jazdy", "J_9002", j2);
    return { rodzaje: rodzajeDla(k), s: saldo(k), kurs: check({ ...j, id: null, data: "2026-12-12", rodzaj: "kurs" }).w.some((x) => x.includes("OK")) };
  });
  assert.deepEqual(r.rodzaje, ["OK"]);
  assert.equal(r.s, 12, "saldo OK bez limitu 30 h");
  assert.ok(r.kurs, "brak ostrzeżenia o rodzaju kurs dla OK");
  assert.equal(saldo("OK_009"), 12);
  await zakladka("kursanci");
  await klik('[data-act="filter"][data-v="OK"]');
  await klik('[data-act="openK"][data-id="OK_009"]');
  await klik('[data-act="toggleKset"]');
  await wybierz("#kst", "OL");
  await strona().waitForTimeout(500);
  let s = stanSerwera();
  assert.equal(s.kursanci.OK_009.kategoria, "OL"); assert.equal(s.kursanci.OK_009.id, "OK_009");
  assert.equal(s.jazdy.J_9001.rodzaj, "OL"); assert.equal(s.jazdy.J_9002.rodzaj, "OL");
  await wybierz("#kst", "OK");
  await strona().waitForTimeout(500);
  s = stanSerwera();
  assert.equal(s.jazdy.J_9001.rodzaj, "OK"); assert.equal(s.kursanci.OK_009.kategoria, "OK");
  await wybierz("#kst", "w_trakcie");
  await strona().waitForTimeout(500);
  s = stanSerwera();
  assert.equal(s.kursanci.OK_009.kategoria, "staly"); assert.equal(s.kursanci.OK_009.zOL, true);
  assert.equal(s.jazdy.J_9001.rodzaj, "OK");
  assert.equal(saldo("OK_009"), 12, "godziny OK liczą się po przejściu na stałego");
});

await przypadek("P-044: losowanie zad. 1 – zwinięte, losuje 1+1, losuj ponownie", async () => {
  await start({ data: "2026-12-18T10:00", ekran: "telefon" });
  await zakladka("ustawienia");
  assert.equal(await strona().locator(".los-b").count(), 0, "powinno być zwinięte");
  await klik('[data-act="losToggle"]');
  assert.equal((await tekst(".los-b")).trim(), "Losuj");
  await klik('[data-act="losuj"]');
  const l = await strona().locator(".los-w > div").allInnerTexts();
  assert.equal(l.length, 2);
  const G1 = ["Poziom oleju w silniku", "Poziom płynu chłodzącego", "Poziom płynu hamulcowego", "Płyn w zbiorniku spryskiwaczy", "Sygnał dźwiękowy"];
  assert.ok(G1.includes(l[0]), l[0]);
  assert.ok(/światł|Kierunkowskazy/i.test(l[1]), l[1]);
  assert.equal((await tekst(".los-b")).trim(), "Losuj ponownie");
});

await przypadek("P-044b: losowanie – nakładka na cały ekran (telefon, tablet pion/poziom), Zamknij, focus „Imię”", async () => {
  for (const ekran of ["telefon", "tablet", { width: 1280, height: 800 }]) {
    await start({ data: "2026-12-18T10:00", ekran });
    await zakladka("ustawienia");
    await klik('[data-act="losToggle"]');
    const vp = strona().viewportSize();
    const r = await strona().evaluate(() => { const o = document.getElementById("los").getBoundingClientRect(), b = document.querySelector(".los-b").getBoundingClientRect(); return { w: o.width, h: o.height, bh: b.height, bw: b.width }; });
    assert.equal(Math.round(r.w), vp.width); assert.equal(Math.round(r.h), vp.height);
    assert.ok(r.bh >= vp.height * 0.24, "przycisk za niski " + r.bh); assert.ok(r.bw >= vp.width - 40);
    await klik('[data-act="losuj"]');
    const fs = await strona().evaluate(() => parseFloat(getComputedStyle(document.querySelector(".los-w")).fontSize));
    assert.ok(fs >= 39, "czcionka " + fs);
    assert.equal((await tekst(".los-b")).trim(), "Losuj ponownie");
    await klik('[data-act="losClose"]');
    assert.equal(await strona().evaluate(() => document.getElementById("los").hidden), true);
  }
  await start({ data: "2026-12-18T10:00", ekran: "telefon" });
  await zakladka("kursanci");
  await klik('[data-act="newK"]');
  await strona().waitForTimeout(100);
  assert.equal(await strona().evaluate(() => document.activeElement.id), "nk-im");
});
