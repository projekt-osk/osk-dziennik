// P-050: generator w pełnym grafiku – wielu kursantów z ćwiartkami, stałe jazdy o niepełnych godzinach, losowe układy.
import assert from "node:assert/strict";
import { przypadek, start, strona } from "./srodowisko.mjs";

await przypadek("P-050: generator – 60 losowych grafików z niepełnymi godzinami", async () => {
  await start({ data: "2026-12-04T10:00" });
  const w = await strona().evaluate(() => {
    let z = 12345; const los = () => (z = (z * 1103515245 + 12345) % 2147483648) / 2147483648, li = (a, b) => a + Math.floor(los() * (b - a + 1));
    const wzor = clone(S.K.ID_001), bl = [], st = { jazd: 0, dlug: {}, koniec: 0, ms: 0 };
    for (let n = 0; n < 60; n++) {
      S.K = {}; S.J = {};
      const N = li(5, 10);
      for (let i = 1; i <= N; i++) { const id = "ID_" + String(i).padStart(3, "0"), a = 360 + 60 * li(0, 6);
        const rem = i <= 4 ? li(1, 16) / 4 : li(1, 100) / 4;
        S.K[id] = { ...clone(wzor), id, imie: "K" + i, aktywny: true, kategoria: "staly", status: "w_trakcie", saldo_przed: 30 - rem, jazdy_inni: [], woli_3h: los() < .2, wyjatki: [],
          dostepnosc: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [String(d), d < 5 && los() < .75 ? [[a, Math.min(1200, a + 60 * li(4, 12))]] : []])) }; }
      for (let d = 0; d < 5; d++) if (los() < .6) { const data = addD("2026-12-07", d), h = li(2, 10) / 4, id = "J_9" + n + d, od = 480 + 15 * li(0, 20);
        S.J[id] = { id, data, od, do: od + h * 60, h, kursant: "OB", rodzaj: "dodatkowa", status: "zaplanowana", uwagi: "" }; }
      const stale = Object.values(S.J), t = performance.now(), R = generuj("2026-12-07", "2026-12-20"); st.ms = Math.max(st.ms, performance.now() - t);
      const T = (m) => bl.push(`grafik ${n}: ${m}`);
      for (const k of Object.values(S.K)) { const js = R.created.filter((j) => j.kursant === k.id).sort(cmpJ), rem = 30 - k.saldo_przed, s = sumH(js), r = rem - s;
        if (r < 0) T(`${k.id} ponad 30 h (${rem} → ${s})`);
        if (r > 0 && r <= 1 && rem > 1) T(`${k.id} zostaje ${r} h (było ${rem}): ${js.map((j) => j.h)}`);
        if (r === 0) { st.koniec++; }
        js.forEach((j, i) => { if (![2, 3].includes(j.h)) { if (r !== 0 || js.filter((x) => ![2, 3].includes(x.h)).length > 1) T(`${k.id} krótka jazda ${j.h} h bez domknięcia kursu`); if (i < js.length - 1) st.wczesniej = (st.wczesniej || 0) + 1; }
          if (!cover(studWin(k, j.data), j.od, j.od + j.h * 60)) T(`${k.id} poza dostępnością`); if (j.od % 15) T("początek nie co 15 min"); st.dlug[j.h] = (st.dlug[j.h] || 0) + 1; st.jazd++; }); }
      for (let d = 0; d < 14; d++) { const data = addD("2026-12-07", d), a = [...stale, ...R.created].filter((j) => j.data === data).sort((x, y) => x.od - y.od);
        if (sumH(a) > 11) T(`${data} ${sumH(a)} h`);
        a.forEach((j, i) => { if (i && a[i - 1].od + a[i - 1].h * 60 > j.od) T(`${data} kolizja`); });
        const O = odstepy(a, data); if (O.brak || O.krotka) T(`${data} brak przerwy: ${a.map((j) => t2s(j.od) + "/" + j.h)}`);
        if (O.G.some((x) => x.luka > 0)) T(`${data} luka: ${a.map((j) => t2s(j.od) + "/" + j.h + (stale.includes(j) ? "s" : ""))}`); }
    }
    return { bl, st };
  });
  if (process.env.OSK_PODGLAD) console.log(JSON.stringify(w.st), w.bl.length, "\n" + w.bl.slice(0, 25).join("\n"));
  assert.ok(w.st.jazd > 500, "za mało jazd: " + w.st.jazd);
  assert.equal(w.bl.length, 0, w.bl.slice(0, 3).join(" | "));
});
