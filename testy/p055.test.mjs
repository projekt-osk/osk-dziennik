// P-055: komentarze do ✕ widoczne u przełożonej w „Do poprawy”.
import assert from "node:assert/strict";
import { przypadek, start, strona, tekst, stanSerwera, pauza, klik, zrzut, bledyStrony } from "./srodowisko.mjs";

await przypadek("P-055: komentarze w pg_kursanci i na stronie podglądu; po ✓ znikają; inni kursanci i uwagi jazd nie", async () => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  const nr = await strona().evaluate(() => {
    const u = S.META.slowniki.umiejetnosci.slice(0, 3).map((x) => x.nr);
    const j = (id, data, kursant, status = "odbyta") => { S.J[id] = { id, data, od: 480, do: 600, h: 2, kursant, rodzaj: "kurs", status, uwagi: "TAJNE" }; put("jazdy", id, S.J[id]); };
    j("J_0901", "2026-12-20", "ID_002"); j("J_0902", "2026-12-22", "ID_002"); j("J_0903", "2026-12-28", "ID_002"); j("J_0904", "2026-12-29", "ID_002", "odwołana"); j("J_0905", "2026-12-21", "ID_001");
    saveK(S.K.ID_001, (c) => { delete c.osk_kowalik; c.oznaczenia = { [u[0]]: [["J_0905", "X", "OBCY"]] }; });
    saveK(S.K.ID_002, (c) => { c.osk_kowalik = true; c.oznaczenia = {
      [u[0]]: [["J_0903", "X", "za późno hamuje przed pasami <b>, nie patrzy w lusterko"], ["J_0901", "X", "STARY"], ["J_0902", "V"], ["J_0904", "X", "ODWOLANA"]],
      [u[1]]: [["J_0901", "X", "pierwszy"], ["J_0902", "X", "drugi"]], [u[2]]: [["J_0902", "X"]] }; });
    return u;
  });
  await pauza(1500);
  let k = stanSerwera().pg_kursanci.ID_002;
  assert.equal(k.doPoprawy.length, 3);
  assert.deepEqual(k.komentarze.map((x) => [x.um.split(" ")[0], x.data, x.txt]),
    [[nr[0], "2026-12-28", "za późno hamuje przed pasami <b>, nie patrzy w lusterko"], [nr[1], "2026-12-22", "drugi"], [nr[1], "2026-12-20", "pierwszy"]]);
  const s = JSON.stringify([stanSerwera().pg_kursanci, stanSerwera().pg_jazdy]);
  for (const x of ["OBCY", "TAJNE", "STARY", "ODWOLANA"]) assert.ok(!s.includes(x), x);
  const pg = JSON.stringify({ pg_jazdy: stanSerwera().pg_jazdy, pg_kursanci: stanSerwera().pg_kursanci });
  // po ✓ na najnowszej jeździe komentarze znikają z podglądu
  await strona().evaluate((n) => saveK(S.K.ID_002, (c) => { c.oznaczenia = { [n]: [["J_0901", "X", "pierwszy"], ["J_0903", "V"]] }; }), nr[1]);
  await pauza(1500);
  k = stanSerwera().pg_kursanci.ID_002; assert.deepEqual(k.doPoprawy, []); assert.ok(!("komentarze" in k));
  const P = strona();
  await P.route("**/podglad/fb-podglad.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: `const D=${pg};
    window.pgFb={srodowisko:"prod",onUser:(f)=>setTimeout(()=>f({uid:"p"})),login:async()=>{},logout:async()=>{},
      listen:(c,ok)=>{setTimeout(()=>ok(Object.entries(D[c]).map(([id,d])=>({id,...d}))));return()=>{}}};dispatchEvent(new Event("pg-fb"));` }));
  await P.goto("https://osk.test/podglad/index.html"); await P.waitForSelector(".tyd");
  await klik('[data-act="tab"][data-v="kursanci"]'); await klik('[data-act="pk"][data-id="ID_002"]');
  assert.deepEqual(await P.locator(".pgpop .pgkom").allInnerTexts(), ["za późno hamuje przed pasami <b>, nie patrzy w lusterko (28.12)", "drugi (22.12)", "pierwszy (20.12)"]);
  assert.equal(await P.locator(".pgpop-r").count(), 3);
  assert.ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "przewijanie w poziomie");
  if (process.env.OSK_PODGLAD) await zrzut("p055");
  assert.deepEqual(bledyStrony(), []);
});
