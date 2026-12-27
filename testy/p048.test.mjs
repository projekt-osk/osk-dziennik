// P-048: „Wyjeżdżone u mnie” bez godzin u innego instruktora (karta, lista, kopia dla przełożonej); SMS bez „ASAP”.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { przypadek, start, zakladka, klik, wpisz, stanSerwera, strona, tekst, pauza } from "./srodowisko.mjs";
const TU = dirname(fileURLToPath(import.meta.url));

await przypadek("P-048: wcześniej → inny instruktor zmienia „u mnie”, saldo bez zmian", async () => {
  const d = JSON.parse(readFileSync(join(TU, "dane", "podstawowe.json"), "utf8"));
  const k = d.kursanci.find((x) => x.id === "OL_001");
  Object.assign(k, { kategoria: "OK", status: "OK", saldo_przed: 6, osk_kowalik: true });
  d.jazdy = d.jazdy.filter((j) => j.kursant !== "OL_001");
  d.jazdy.push({ id: "J_0201", data: "2026-12-16", od: 480, do: 600, h: 2, kursant: "OL_001", rodzaj: "OK", status: "odbyta", uwagi: "" });
  await start({ dane: d, data: "2026-12-18T10:00" });
  await zakladka("kursanci");
  await klik('[data-act="filter"][data-v="OK"]');
  await klik('[data-act="openK"][data-id="OL_001"]');
  assert.equal((await tekst(".hero-n")).trim(), "8 h");
  await klik('[data-act="toggleKset"]');
  await wpisz("#kwcz", "0"); await klik('[data-act="wczSave"]'); await klik('[data-act="wczSave"]');
  await wpisz("#iih", "6"); await klik('[data-act="iiSave"]');
  assert.equal((await tekst(".hero-n")).trim(), "2 h");
  assert.match(await strona().innerText("#view"), /u innego instruktora 6 h · razem 8 h/);
  await pauza(2500);
  const G = stanSerwera().pg_kursanci.OL_001.godziny;
  assert.equal(G.saldo, 8); assert.equal(G.inni, 6);
  // strona przełożonej na tych samych danych
  const P = strona(), pg = JSON.stringify({ pg_jazdy: stanSerwera().pg_jazdy, pg_kursanci: stanSerwera().pg_kursanci });
  await P.route("**/podglad/fb-podglad.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: `
    const D=${pg};window.pgFb={srodowisko:"test",onUser:(f)=>setTimeout(()=>f({uid:"p",email:"p@osk.test"})),login:async()=>{},logout:async()=>{},
      listen:(c,ok)=>{setTimeout(()=>ok(Object.entries(D[c]).map(([id,d])=>({id,...d}))));return()=>{}}};
    dispatchEvent(new Event("pg-fb"));` }));
  await P.goto("https://osk.test/podglad/index.html"); await P.waitForSelector(".tyd, .pglist", { timeout: 10000 });
  await klik('[data-act="tab"][data-v="kursanci"]');
  assert.match(await tekst('[data-act="pk"][data-id="OL_001"]'), /OK · 2 h/);
  await klik('[data-act="pk"][data-id="OL_001"]');
  assert.equal((await tekst(".hero-n")).trim(), "2 h");
  assert.match(await strona().innerText("#view"), /u innego instruktora 6 h · razem 8 h/);
});

await przypadek("P-048: SMS z propozycją bez ASAP", async () => {
  await start({ data: "2026-11-25T10:00" });
  const t = await strona().evaluate(() => {
    const j = (id, data) => (S.J[id] = { id, data, od: 600, do: 720, h: 2, kursant: "ID_001", rodzaj: "kurs", status: CZEKA, uwagi: "" });
    Object.values(S.J).filter((x) => x.kursant === "ID_001").forEach((x) => delete S.J[x.id]);
    j("J_0301", "2026-12-01"); const a = smsTxt("ID_001"); j("J_0302", "2026-12-02"); return [a, smsTxt("ID_001")];
  });
  assert.ok(t[0].endsWith("Daj proszę znać jak najszybciej, czy termin Ci odpowiada."), t[0]);
  assert.ok(t[1].endsWith("Daj proszę znać jak najszybciej, czy wszystkie terminy Ci odpowiadają."), t[1]);
});
