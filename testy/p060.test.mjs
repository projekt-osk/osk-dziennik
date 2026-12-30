// P-060: karta kursanta (aplikacja instruktora) – „Do poprawy” z komentarzami, jak u przełożonej.
import assert from "node:assert/strict";
import { przypadek, start, zakladka, klik, strona, pauza, zrzut, bledyStrony } from "./srodowisko.mjs";
await przypadek("P-060: komentarze w „Do poprawy” na karcie; bez ✓-starych, odwołanych; także kursant spoza OSK Kowalik", async () => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  await strona().evaluate(() => {
    const u = S.META.slowniki.umiejetnosci.slice(0, 3).map((x) => x.nr);
    const j = (id, data, status = "odbyta") => { S.J[id] = { id, data, od: 480, do: 600, h: 2, kursant: "ID_001", rodzaj: "kurs", status, uwagi: "" }; put("jazdy", id, S.J[id]); };
    j("J_0901", "2026-12-20"); j("J_0902", "2026-12-22"); j("J_0903", "2026-12-28"); j("J_0904", "2026-12-29", "odwołana");
    saveK(S.K.ID_001, (c) => { delete c.osk_kowalik; c.oznaczenia = {
      [u[0]]: [["J_0901", "X", "STARY"], ["J_0902", "V"], ["J_0903", "X", "za późno hamuje przed pasami <b>, nie patrzy w lusterko"], ["J_0904", "X", "ODWOLANA"]],
      [u[1]]: [["J_0901", "X", "pierwszy"], ["J_0902", "X", "drugi"]], [u[2]]: [["J_0902", "X"]] }; });
  });
  await zakladka("kursanci"); await klik('[data-act="openK"][data-id="ID_001"]'); await klik('[data-act="ktab"][data-v="dane"]'); await pauza(300);
  const P = strona();
  assert.equal(await P.locator(".pgpop-r").count(), 3);
  assert.deepEqual(await P.locator(".pgkom").allInnerTexts(), ["za późno hamuje przed pasami <b>, nie patrzy w lusterko (28.12)", "drugi (22.12)", "pierwszy (20.12)"]);
  assert.ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (process.env.OSK_PODGLAD) { await P.locator(".pgpop").scrollIntoViewIfNeeded(); await zrzut("p060"); }
  assert.deepEqual(bledyStrony(), []);
});
