// P-045: podgląd przełożonej – okrojona kopia pg_jazdy / pg_kursanci, checkbox „OSK Kowalik”, podział rejestrów, strona podglad/.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { przypadek, start, zakladka, klik, wybierz, wpisz, stanSerwera, strona, pauza, tekst, bledyStrony } from "./srodowisko.mjs";

const TU = dirname(fileURLToPath(import.meta.url));
const dane = () => {
  const d = JSON.parse(readFileSync(join(TU, "dane", "podstawowe.json"), "utf8"));
  const K = Object.fromEntries(d.kursanci.map((k) => [k.id, k]));
  K.ID_002.osk_kowalik = true; K.ID_004.osk_kowalik = true;
  K.ID_002.oznaczenia = { "1.1": [["J_0101", "X"]] }; K.ID_002.uwagi = "Uwaga ogólna"; K.ID_002.preferencje = "PRYWATNE";
  K.ID_002.wyjatki = [{ od: "2027-01-10", do: "2027-01-12", okna: [], powod: "PRYWATNY POWÓD" }];
  const j = (id, data, od, kursant, status, extra = {}) => d.jazdy.push({ id, data, od, do: od + 120, h: 2, kursant, rodzaj: "kurs", status, uwagi: "", ...extra });
  j("J_0101", "2026-12-16", 600, "ID_002", "odbyta", { uwagi: "parkowanie" });
  j("J_0102", "2026-12-17", 600, "ID_002", "czeka na kursanta");
  j("J_0103", "2026-12-15", 600, "ID_002", "odwołana");
  j("J_0104", "2026-12-16", 900, "ID_001", "zaplanowana");
  j("J_0105", "2027-01-05", 900, "ID_001", "zaplanowana", { uwagi: "TAJNE" });
  j("J_0106", "2027-01-06", 900, "ID_003", "propozycja");
  j("J_0107", "2027-01-07", 900, "ID_003", "odwołana");
  j("J_0108", "2027-01-08", 600, "ID_002", "zaplanowana");
  j("J_0109", "2026-12-16", 480, "OL_001", "odbyta", { rodzaj: "OL" });
  return d;
};
const czekajPg = async (fn, ms = 4000) => { const t0 = Date.now(); for (;;) { try { return fn(stanSerwera()); } catch (e) { if (Date.now() - t0 > ms) throw e; await pauza(250); } } };

await przypadek("P-045: dokumenty pg – tylko dozwolone pola, „zajęte” bez danych, filtr daty i statusów", async () => {
  await start({ dane: dane(), data: "2026-12-18T10:00" });
  const s = await czekajPg((s) => { assert.ok(s.pg_jazdy && s.pg_kursanci, "brak kolekcji pg"); assert.equal(Object.keys(s.pg_jazdy).length, 6); return s; });
  assert.deepEqual(Object.keys(s.pg_jazdy).sort(), ["J_0005", "J_0006", "J_0011", "J_0012", "J_0101", "J_0108"]);
  const POLA_K = ["data", "do", "etykieta", "h", "kursant", "od", "rodzaj", "status"];
  for (const id of ["J_0005", "J_0006", "J_0011", "J_0012", "J_0101", "J_0108"]) assert.deepEqual(Object.keys(s.pg_jazdy[id]).sort(), POLA_K, id);
  assert.equal(s.pg_jazdy.J_0011.kursant, "ID_004"); assert.ok(!("platnosc" in s.pg_jazdy.J_0011) && !("kwota" in s.pg_jazdy.J_0011));
  assert.ok(!("uwagi" in s.pg_jazdy.J_0101), "uwagi jazdy nie mogą trafić do pg");
  assert.equal(s.pg_jazdy.J_0105, undefined, "inni kursanci nie mogą trafić do pg");
  assert.ok(!JSON.stringify(s.pg_jazdy).includes("ID_001") && !JSON.stringify(s.pg_jazdy).includes("TAJNE"));
  assert.deepEqual(Object.keys(s.pg_kursanci).sort(), ["ID_002", "ID_004"]);
  const k = s.pg_kursanci.ID_002;
  assert.deepEqual(Object.keys(k).sort(), ["doPoprawy", "dostepnosc", "etykieta", "godziny", "id", "kategoria", "status", "uwagi", "wyjatki"]);
  assert.equal(k.etykieta, "Bartek Ma"); assert.equal(k.uwagi, "Uwaga ogólna");
  assert.equal(k.doPoprawy.length, 1); assert.ok(k.doPoprawy[0].startsWith("1.1"));
  assert.deepEqual(k.godziny, { saldo: 16, zaplanowane: 4, czeka: 2, limit: 30, dodatkowe: 0 });
  assert.ok(!JSON.stringify(s.pg_kursanci).includes("PRYWATN"), "preferencje/powód wyjątku w pg");
  assert.equal(s.pg_kursanci.ID_004.godziny.limit, 30);
});

await przypadek("P-045: odznaczenie „OSK Kowalik” usuwa kartę, jazdy → „zajęte”/usunięte; Odśwież usuwa nadmiarowe", async () => {
  await start({ dane: dane(), data: "2026-12-18T10:00" });
  await czekajPg((s) => assert.ok(s.pg_kursanci?.ID_002));
  await zakladka("kursanci");
  await klik('[data-act="openK"][data-id="ID_002"]');
  await klik('[data-act="toggleKset"]');
  assert.equal(await strona().isChecked("#kkow"), true, "kkow");
  await strona().uncheck("#kkow"); await pauza(300);
  const s = await czekajPg((s) => { assert.ok(!s.pg_kursanci.ID_002); assert.ok(!s.pg_jazdy.J_0101); return s; });
  assert.ok(!("osk_kowalik" in s.kursanci.ID_002));
  assert.ok(!s.pg_jazdy.J_0005 && !s.pg_jazdy.J_0006);
  assert.equal(s.pg_jazdy.J_0108, undefined, "po odznaczeniu jazdy znikają z pg");
  await strona().evaluate(() => S.db.set("pg_jazdy", "J_9999", { data: "2027-02-01", od: 1, do: 2, zajete: true }));
  await zakladka("ustawienia");
  await klik('[data-act="pgOdswiez"]');
  await czekajPg((s) => assert.ok(!s.pg_jazdy.J_9999, "nadmiarowy dokument nie usunięty"));
});

await przypadek("P-045: podział rejestrów (Kowalik vs pozostali), checkbox w Nowym kursancie", async () => {
  await start({ dane: dane(), data: "2026-12-18T10:00" });
  const r = await strona().evaluate(() => ({ d0: rejDane("2026-12", false).suma, d1: rejDane("2026-12", true).suma,
    n0: rejDane("2026-11", false).suma, n1: rejDane("2026-11", true).suma, f: rejDane("2026-12", true).firma, f0: rejDane("2026-12").firma }));
  assert.deepEqual(r, { d0: 2, d1: 2, n0: 10, n1: 4, f: "Ośrodek Szkolenia Kierowców „Kowalik” Spółka Jawna", f0: "" });
  await zakladka("ustawienia");
  await klik('[data-act="rejToggle"][data-kow="1"]');
  assert.ok((await tekst(".rejkow")).includes("ul. 3 Maja 62, 43-450 Ustroń"));
  await zakladka("kursanci");
  await klik('[data-act="newK"]');
  assert.equal(await strona().isChecked("#nk-kow"), true, "domyślnie stały");
  await wpisz("#nk-im", "Ewa");
  await wybierz("#nk-kat", "OL");
  assert.equal(await strona().isChecked("#nk-kow"), false, "OL");
  assert.equal(await strona().inputValue("#nk-im"), "Ewa", "imię");
  await wybierz("#nk-kat", "OK");
  assert.equal(await strona().isChecked("#nk-kow"), true, "OK");
  await strona().uncheck("#nk-kow"); await pauza(200);
  await wybierz("#nk-kat", "staly");
  assert.equal(await strona().isChecked("#nk-kow"), false, "ręczna zmiana nadpisana");
  await wpisz("#nk-lit", "Ko");
  await klik('[data-act="saveNewK"]');
  const k = stanSerwera().kursanci.ID_005;
  assert.ok(k, "brak ID_005"); assert.ok(!k.osk_kowalik);
});

await przypadek("P-045: strona podglad/ – tydzień, zajęte, szczegóły, kursanci, rejestr (zaślepka tylko pg_*)", async () => {
  await start({ dane: dane(), data: "2026-12-18T10:00", ekran: "tablet" });
  const s = await czekajPg((s) => { assert.equal(Object.keys(s.pg_jazdy || {}).length, 6); return s; });
  const P = strona();
  const pg = JSON.stringify({ pg_jazdy: s.pg_jazdy, pg_kursanci: s.pg_kursanci });
  await P.route("**/podglad/fb-podglad.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: `
    const D=${pg};window.__czytane=[];
    window.pgFb={srodowisko:"test",onUser:(f)=>setTimeout(()=>f({uid:"p",email:"p@osk.test"})),login:async()=>{},logout:async()=>{},
      listen:(c,ok)=>{window.__czytane.push(c);if(!D[c])throw new Error("niedozwolona kolekcja "+c);setTimeout(()=>ok(Object.entries(D[c]).map(([id,d])=>({id,...d}))));return()=>{}}};
    dispatchEvent(new Event("pg-fb"));` }));
  await P.goto("https://osk.test/podglad/index.html");
  await P.waitForSelector(".tyd", { timeout: 10000 });
  let t = await tekst("#view");
  assert.ok(t.includes("Bartek Ma"), "brak jazdy Kowalik w tygodniu");
  assert.ok(!t.includes("Koszty") && !t.includes("Gotówka"));
  await klik('.tyb[data-act="pj"][data-id="J_0101"]');
  t = await tekst(".pgdet"); assert.ok(!t.includes("parkowanie") && t.includes("odbyta"));
  await klik('[data-act="tydNav"][data-n="7"]'); await klik('[data-act="tydNav"][data-n="7"]'); await klik('[data-act="tydNav"][data-n="7"]');
  t = await tekst(".tyd"); assert.ok(!t.includes("zajęte"), "zajęte nie mogą być widoczne");
  assert.equal(await P.locator(".tyb.zaj[data-act]").count(), 0);
  assert.equal(await P.locator('[data-act="tydNav"][data-n="0"]').count(), 1, "przycisk Bieżący poza bieżącym tygodniem");
  await P.setViewportSize({ width: 390, height: 800 }); await pauza(300);
  assert.equal(await P.locator(".pglist").count(), 1, "telefon w pionie – lista dni"); assert.equal(await P.locator(".tyg").count(), 0);
  assert.ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "przewijanie w poziomie na telefonie");
  await P.setViewportSize({ width: 1280, height: 800 }); await pauza(300);
  await klik('[data-act="tab"][data-v="kursanci"]');
  await klik('[data-act="pk"][data-id="ID_002"]');
  t = await tekst("#view"); assert.ok(t.includes("Uwaga ogólna") && t.includes("Do poprawy") && t.includes("16"));
  await klik('[data-act="tab"][data-v="rejestr"]');
  t = await tekst(".rejcard"); assert.ok(t.includes("Spółka Jawna") && t.includes("grudzień 2026"));
  assert.deepEqual(await P.evaluate(() => [pgTydCanvas("2027-01-04").width, rejCanvas(rejDane("2026-12", true)).height]), [1754, 1754], "PDF");
  assert.deepEqual((await P.evaluate(() => window.__czytane)).sort(), ["pg_jazdy", "pg_kursanci"]);
  assert.deepEqual(bledyStrony(), []);
});

await przypadek("P-045: reguły – przełożona tylko read na pg_jazdy i pg_kursanci (kontrola tekstu, bez emulatora)", async () => {
  for (const env of ["prod", "test"]) {
    const r = readFileSync(join(TU, "..", "reguly", `firestore-${env}.rules`), "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
    const uz = [...r.matchAll(/allow ([a-z, ]+): if ([^;]+);/g)].map((m) => [m[1].trim(), m[2].trim()]);
    assert.deepEqual(uz.filter(([, w]) => w.includes("przelozona")), [["read", "przelozona()"], ["read", "przelozona()"]], env);
    assert.ok(/match \/pg_jazdy\/\{id\} \{\s*allow read: if przelozona\(\);\s*\}/.test(r) && /match \/pg_kursanci\/\{id\} \{\s*allow read: if przelozona\(\);\s*\}/.test(r), env);
    assert.ok(r.includes('"WPISZ_UID_PRZELOZONEJ"'), env);
    assert.deepEqual(uz.filter(([, w]) => !w.includes("przelozona")), [["read, write", "instruktor()"]], env);
  }
});
