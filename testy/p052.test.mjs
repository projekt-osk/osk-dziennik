// P-052: z okna jazdy prosto do Trybu jazdy tej jazdy (karta z danego dnia) i do karty kursanta.
import assert from "node:assert/strict";
import { przypadek, start, zakladka, klik, strona, tekst, stanSerwera, zrzut } from "./srodowisko.mjs";
const dodaj = () => strona().evaluate(() => {
  Object.values(S.J).filter((j) => j.kursant === "ID_001" || j.data === today()).forEach((j) => delete S.J[j.id]);
  const j = (id, data, od, status) => (S.J[id] = { id, data, od, do: od + 90, h: 1.5, kursant: "ID_001", rodzaj: "kurs", status, uwagi: "" });
  j("J_0801", addD(today(), -2), 600, "zaplanowana"); j("J_0802", today(), 480, "zaplanowana"); j("J_0803", addD(today(), 2), 600, "zaplanowana"); j("J_0804", addD(today(), 3), 600, "propozycja"); j("J_0805", addD(today(), 4), 600, "odwołana"); render();
});
await przypadek("P-052: niezamknięte jazdy (dziś i sprzed 2 dni) → Tryb jazdy właściwej jazdy", async () => {
  await start({ data: "2026-11-25T10:00" }); await dodaj();
  for (const [id, dz] of [["J_0802", "25.11"], ["J_0801", "23.11"], ["J_0803", "27.11"]]) {
    await strona().evaluate((i) => A.openJ({ dataset: { id: i } }), id);
    assert.match(await tekst(".sh-karta"), new RegExp("Tryb jazdy · " + dz));
    if (process.env.OSK_PODGLAD && id === "J_0802") await zrzut("p052-arkusz");
    await klik('.sh-karta [data-tab="tryb"]');
    assert.equal(await strona().isVisible("#sheet"), false);
    assert.equal(await strona().inputValue("#tj-sel"), id);
  }
});
await przypadek("P-052: droga z ekranu Dziś (Do zamknięcia → Więcej) i zamknięcie jazdy", async () => {
  await start({ data: "2026-11-25T10:00" }); await dodaj(); await zakladka("dzis");
  await strona().evaluate(() => put("jazdy", "J_0802", S.J.J_0802));
  await klik('[data-act="openJ"][data-id="J_0802"]'); await klik('.sh-karta [data-tab="tryb"]'); await klik('[data-act="tfinish"]');
  assert.equal(stanSerwera().jazdy.J_0802.status, "odbyta");
});
await przypadek("P-052: propozycja i odwołana – tylko karta kursanta; nowa jazda bez przycisków", async () => {
  await start({ data: "2026-11-25T10:00" }); await dodaj();
  for (const id of ["J_0804", "J_0805"]) {
    await strona().evaluate((i) => A.openJ({ dataset: { id: i } }), id);
    assert.equal(await strona().locator('.sh-karta [data-tab="tryb"]').count(), 0);
    await klik('.sh-karta [data-act="openK"]'); assert.equal(await strona().locator(".hero-n").count(), 1);
  }
  await klik('.iconbtn.pri[data-act="newJ"]'); assert.equal(await strona().locator(".sh-karta").count(), 0);
});
