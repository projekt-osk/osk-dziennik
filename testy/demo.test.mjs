// Wersja demo (src-demo → demo/): dane demo, wybór dnia w Dziś, tydzień na telefonie w pionie, Dorywczy, jeden rejestr.
process.env.OSK_APP = "demo";
import assert from "node:assert/strict";
const { przypadek, start, zakladka, klik, wpisz, tekst, stanSerwera, saldo, strona, zrzut } = await import("./srodowisko.mjs");
const PUSTO = { kursanci: [], jazdy: [], koszty: [], ustawienia: {} };
const Z = process.env.OSK_ZRZUTY ? zrzut : async () => {};
const wczytaj = async (data, ekran = "telefon") => { await start({ dane: PUSTO, data, ekran }); await zakladka("dzis"); await klik('[data-act="demoGo"]'); };

await przypadek("dane demo: komunikaty na Dziś, po jednym przykładzie", async () => {
  await wczytaj("2026-12-21T09:00");
  const s = stanSerwera(), t = await tekst("#view");
  assert.equal(Object.keys(s.kursanci).length, 13);
  assert.match(t, /Teraz/i); assert.match(t, /Anna Kowalska/); assert.match(t, /Do zamknięcia/);
  assert.match(t, /Czeka na odpowiedź: 2 terminy/); assert.match(t, /Bez żadnej jazdy w tym tygodniu: 1/); assert.match(t, /przerwa/);
  assert.equal(saldo("ID_003"), 26);
  assert.ok(!Object.values(s.jazdy).some((j) => ["2026-12-24", "2026-12-25", "2026-12-26"].includes(j.data) || [0, 6].includes(new Date(j.data).getUTCDay())), "jazda w święto/weekend");
  await Z("dzis");
});
await przypadek("ostrzeżenia tylko zamierzone (różne dni wczytania)", async () => {
  for (const d of ["2026-12-21T09:00", "2027-01-06T12:00", "2027-01-15T18:00", "2027-02-13T10:00", "2027-02-17T07:00"]) {
    await wczytaj(d);
    const o = await strona().evaluate(() => { const r = []; Object.values(S.J).forEach((j) => check(j).w.forEach((w) => r.push(w))); const dni = [...new Set(Object.values(S.J).map((j) => j.data))].flatMap((x) => dayCheck(Object.values(S.J).filter((j) => j.data === x), x)); return { r: r.sort(), dni, wm: weekMin(monday(today())).map((x) => x.k.id) }; });
    assert.equal(o.r.length, 3, d + " " + JSON.stringify(o.r)); assert.match(o.r[0], /Poza dostępnością/); assert.match(o.r[1], /Poza dostępnością/); assert.match(o.r[2], /Termin minął/);
    assert.deepEqual(o.dni, ["Luka 120 min (12:00–14:00)"], d); assert.deepEqual(o.wm, ["ID_006"], d);
  }
});
await przypadek("Dziś: inny dzień z edycją i powrót", async () => {
  await wczytaj("2026-12-21T09:00");
  await klik('[data-act="dzien"][data-n="1"]');
  assert.match(await tekst("#topbar"), /Wtorek/); assert.match(await tekst("#view"), /Natalia Dąbrowska/); assert.match(await tekst("#view"), /luka/);
  await Z("dzis-inny");
  await klik(".hero .okb");
  const n = Object.values(stanSerwera().jazdy).find((j) => j.data === "2026-12-22" && j.kursant === "ID_007"); assert.equal(n.status, "odbyta");
  await strona().fill("#dzd", "2026-12-28"); await strona().waitForTimeout(300);
  assert.match(await tekst("#topbar"), /Poniedziałek/); assert.match(await tekst("#view"), /Jakub Kamiński/);
  await klik('.iconbtn.pri[data-act="newJ"]'); assert.equal(await strona().inputValue("#d-d"), "2026-12-28"); await klik('.sheet [data-act="closeSheet"]');
  await zakladka("grafik"); assert.match(await tekst("#topbar"), /21\.12/);
  await zakladka("dzis"); await klik('[data-act="dzien"][data-n="0"]'); assert.match(await tekst("#topbar"), /Dziś/);
  assert.ok(!/Podgląd/.test(await tekst("body")));
});
await przypadek("Grafik: tydzień na telefonie w pionie bez przewijania w bok", async () => {
  for (const [ekran, nazwa] of [[{ width: 360, height: 800 }, "pion"], [{ width: 320, height: 640 }, "pion320"], [{ width: 412, height: 915 }, "pion412"]]) {
    await wczytaj("2026-12-21T09:00", ekran); await zakladka("grafik"); await klik('[data-act="tydToggle"]');
    const m = async () => strona().evaluate(() => { const w = document.querySelector(".tyw"); return [w.scrollWidth - w.clientWidth, document.documentElement.scrollWidth - innerWidth]; });
    assert.ok((await m()).every((x) => x <= 1), nazwa + JSON.stringify(await m()));
    await strona().locator(".tyd").scrollIntoViewIfNeeded(); await Z("tydzien-" + nazwa);
    await klik(".tywkb"); assert.ok((await m()).every((x) => x <= 1), "weekend " + nazwa); assert.equal(await strona().locator(".tyhd").count(), 7);
  }
  await wczytaj("2026-12-21T09:00", { width: 800, height: 360 }); await zakladka("grafik"); await klik('[data-act="tydToggle"]');
  assert.equal(await strona().locator(".tysh").first().isVisible(), false); await Z("tydzien-poziom");
  await wczytaj("2026-12-21T09:00", "tablet"); await zakladka("grafik"); await klik('[data-act="tydToggle"]'); await Z("tydzien-tablet");
});
await przypadek("Kursanci: grupa Dorywczy, nowy dorywczy, przejście na stałego", async () => {
  await wczytaj("2026-12-21T09:00"); await zakladka("kursanci"); await Z("kursanci");
  assert.ok(!/\bOL\b|\bOK\b/.test(await tekst("#view")));
  await klik('[data-act="filter"][data-v="dorywczy"]'); assert.match(await tekst("#view"), /Karolina Mazur/);
  await klik('[data-act="newK"]'); await wpisz("#nk-im", "ewa"); await wpisz("#nk-lit", "Nowak-Lis"); await strona().selectOption("#nk-kat", "dorywczy"); await strona().waitForTimeout(200);
  await klik('[data-act="saveNewK"]');
  const k = stanSerwera().kursanci.DO_003; assert.equal(k.litery, "Nowak-Lis"); assert.equal(k.kategoria, "dorywczy");
  await zakladka("kursanci"); await klik('[data-act="openK"][data-id="DO_001"]'); await klik('[data-act="toggleKset"]');
  await strona().selectOption("#kst", "w_trakcie"); await strona().waitForTimeout(300);
  assert.equal(stanSerwera().kursanci.DO_001.kategoria, "staly"); assert.equal(saldo("DO_001"), 2);
});
await przypadek("Więcej: jeden rejestr, bez OSK Kowalik i podglądu przełożonej", async () => {
  await wczytaj("2026-12-21T09:00"); await zakladka("ustawienia"); const t = await tekst("#view");
  assert.equal((t.match(/Rejestr godzin/g) || []).length, 1); assert.ok(!/Kowalik|rzełożon|uid/i.test(t)); await Z("wiecej");
  await klik('[data-act="rejToggle"]'); await klik('[data-act="gotToggle"]'); assert.match(await tekst("#view"), /240/);
});
await przypadek("generator i zatwierdzenie tygodnia działają na danych demo", async () => {
  await wczytaj("2026-12-21T09:00"); await zakladka("grafik"); await klik('[data-act="genToggle"]');
  await strona().fill("#g-od", "2026-12-28"); await strona().fill("#g-do", "2027-01-08"); await klik('[data-act="genGo"]');
  const pr = Object.values(stanSerwera().jazdy).filter((j) => j.status === "propozycja"); assert.ok(pr.length > 5); assert.ok(pr.some((j) => j.kursant === "ID_006"));
  await klik('[data-act="genToggle"]'); await klik('[data-act="genApproveWeek"]'); const cz = Object.values(stanSerwera().jazdy).filter((j) => j.status === "czeka na kursanta"); assert.ok(cz.length > 2); assert.ok(cz.some((j) => j.kursant === "ID_006"));
});
await przypadek("reset: dwa dotknięcia, dane wracają", async () => {
  await wczytaj("2026-12-21T09:00"); await klik(".hero .okb"); await zakladka("ustawienia"); await klik('[data-act="demoGo"]');
  assert.match(await tekst("#view"), /dotknij ponownie/); await klik('[data-act="demoGo"]');
  assert.equal(stanSerwera().jazdy.J_0015.status, "zaplanowana"); assert.equal(Object.keys(stanSerwera().jazdy).length, 53);
});
await przypadek("SMS bez ASAP (1 i kilka terminów), nazwy umiejętności, pasek", async () => {
  await wczytaj("2026-12-21T09:00");
  const w = await strona().evaluate(() => { const dwa = smsTxt("ID_005"), l = smsJazdy("ID_005"); delete S.J[l[1].id]; return [dwa, smsTxt("ID_005"), ...S.META.slowniki.umiejetnosci.map((u) => u.nazwa)].join("|"); });
  assert.match(w, /jak najszybciej, czy wszystkie terminy Ci odpowiadają/); assert.match(w, /jak najszybciej, czy termin Ci odpowiada/);
  assert.ok(!/ASAP|Łuk na placu/.test(w), w); assert.match(w, /Pas ruchu\|Zatrzymanie w wyznaczonym miejscu/);
  assert.match(await tekst(".testbar"), /^DEMO – dane testowe$/);

});
await przypadek("logowanie e-mailem: błędne i dobre hasło", async () => {
  await wczytaj("2026-12-22T09:00"); assert.equal(await strona().locator('.les .wn').count(), 1); await strona().locator('.les .wn').scrollIntoViewIfNeeded(); await Z("dzis-ostrzezenie");
  await zakladka("grafik"); assert.equal(await strona().locator('.blk .warn').count(), 1); await strona().locator('.blk .warn').scrollIntoViewIfNeeded(); await Z("grafik-ostrzezenie");
  await strona().evaluate(() => window.oskFb.logout()); await strona().waitForTimeout(300);
  await strona().fill("#dl-mail", "gosc@wp.pl"); await strona().fill("#dl-haslo", "zle"); await klik("#dl-ok");
  assert.match(await tekst("#view"), /Nieprawidłowy e-mail lub hasło/); assert.equal(await strona().inputValue("#dl-mail"), "gosc@wp.pl"); await Z("logowanie");
  await strona().fill("#dl-haslo", "dobre"); await strona().press("#dl-haslo", "Enter"); await strona().waitForTimeout(500);
  await zakladka("dzis"); assert.match(await tekst("#view"), /Anna Kowalska/);
});
await przypadek("grafik do 10.01 i generator wypełnia resztę stycznia", async () => {
  await wczytaj("2026-12-22T09:00"); await zakladka("grafik");
  for (let i = 0; i < 2; i++) await klik('[data-act="week"][data-n="1"]').catch(() => strona().evaluate(() => { S.week = "2027-01-04"; render(); }));
  await strona().evaluate(() => { S.week = "2027-01-04"; S.day = "2027-01-04"; render(); });
  await klik('[data-act="tydToggle"]'); await strona().locator(".tyd").scrollIntoViewIfNeeded(); await Z("styczen-tydzien");
  await klik('[data-act="genToggle"]'); assert.equal(await strona().inputValue("#g-od"), "2027-01-04"); assert.equal(await strona().inputValue("#g-do"), "2027-01-31");
  await klik('[data-act="genGo"]');
  const h = {}; Object.values(stanSerwera().jazdy).filter((j) => j.data >= "2027-01-04" && j.data <= "2027-01-31").forEach((j) => (h[j.data] = (h[j.data] || 0) + j.h));
  assert.equal(Object.keys(h).length, 19); assert.ok(Object.values(h).every((x) => x >= 8 && x <= 10), JSON.stringify(h));
  assert.ok(!h["2027-01-06"]); assert.match(await tekst("#view"), /Dodano: \d+ propozycj/); await Z("styczen-generator");
});
await przypadek("motyw: przełącznik na każdym ekranie, pamiętany, nie kasuje wpisywanego tekstu", async () => {
  await wczytaj("2026-12-22T09:00"); const mot = () => strona().evaluate(() => [document.documentElement.dataset.theme || "", localStorage.getItem("osk-demo-motyw"), getComputedStyle(document.body).backgroundColor].join());
  const jasny = await mot(); await klik(".motyw"); assert.match(await mot(), /^dark,dark/); assert.notEqual((await mot()).split(/,(?=rgb)/)[1], jasny.split(/,(?=rgb)/)[1]); await Z("ciemny-dzis");
  for (const w of ["grafik", "kursanci", "ustawienia"]) { await zakladka(w); assert.equal(await strona().locator(".motyw").count(), 1); assert.ok(await strona().evaluate(() => { const t = document.querySelector("#topbar"), h = t.querySelector("h1"); return document.documentElement.scrollWidth <= innerWidth && h.scrollWidth <= h.clientWidth; }), w); await Z("ciemny-" + w); }
  await zakladka("kursanci"); await klik('[data-act="newK"]'); await strona().fill("#nk-im", "Ewa"); await klik(".motyw");
  assert.equal(await strona().inputValue("#nk-im"), "Ewa"); assert.match(await mot(), /^light,light/);
});
await przypadek("P-048: „Wyjeżdżone u mnie” bez godzin u innego instruktora", async () => {
  await wczytaj("2026-12-22T09:00");
  const r = await strona().evaluate(() => { const k = Object.values(S.K).find((x) => x.kategoria === "dorywczy"), a = uMnie(k), s = saldo(k); k.jazdy_inni = [...(k.jazdy_inni || []), { id: 99, h: 6 }]; const b = uMnie(k), t = daneHtml(k); return { a, b, d: saldo(k) - s, t }; });
  assert.equal(r.a, r.b); assert.equal(r.d, 6); assert.match(r.t, /u innego instruktora \d+ h · razem/);
});
