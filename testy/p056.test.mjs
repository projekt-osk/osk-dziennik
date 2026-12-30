// P-056: numer wersji na dole podglądu; service worker nie przechowuje podglądu.
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { przypadek, start, strona, tekst, klik, zrzut, bledyStrony } from "./srodowisko.mjs";
const T = join(dirname(fileURLToPath(import.meta.url)), "..", "test");
const BUILD = /const BUILD="([^"]+)"/.exec(readFileSync(join(T, "jadro.js"), "utf8"))[1];

await przypadek("P-056: numer wersji przy logowaniu i na każdej zakładce", async () => {
  await start({ data: "2026-12-30T10:00", ekran: "telefon" });
  const P = strona();
  await P.route("**/podglad/fb-podglad.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: `
    window.pgFb={srodowisko:"prod",onUser:(f)=>{window.__u=f;setTimeout(()=>f(null))},login:async()=>{},logout:async()=>{},listen:(c,ok)=>{setTimeout(()=>ok([]));return()=>{}}};dispatchEvent(new Event("pg-fb"));` }));
  await P.goto("https://osk.test/podglad/index.html"); await P.waitForSelector("#pglogin");
  assert.equal(await tekst(".pgver"), "wersja " + BUILD);
  await P.evaluate(() => window.__u({ uid: "p" })); await P.waitForSelector(".tyd");
  for (const v of ["kursanci", "rejestr", "tydzien"]) { await klik(`[data-act="tab"][data-v="${v}"]`); assert.equal(await tekst(".pgver"), "wersja " + BUILD, v); }
  await P.evaluate(() => window.scrollTo(0, 99999)); if (process.env.OSK_PODGLAD) await zrzut("p056");
  assert.deepEqual(bledyStrony(), []);
});

await przypadek("P-056: service worker – podgląd z sieci, aplikacja z pamięci", async () => {
  const h = {}, S = "https://osk.test/osk-dziennik/";
  const self = { addEventListener: (n, f) => (h[n] = f), registration: { scope: S }, location: new URL(S + "sw.js") };
  vm.runInNewContext(readFileSync(join(T, "sw.js"), "utf8"), { self, URL, console, caches: { match: async () => ({}) }, fetch: async () => ({}), Response, Request });
  const obs = (p, o = {}) => { let x = false; h.fetch({ request: { method: "GET", url: S + p, mode: "no-cors", referrer: S, ...o }, respondWith: () => (x = true) }); return x; };
  assert.equal(obs("podglad/", { mode: "navigate" }), false);
  assert.equal(obs("podglad/podglad.js?v=1", { referrer: S + "podglad/" }), false);
  assert.equal(obs("jadro.js?v=1", { referrer: S + "podglad/" }), false);
  assert.equal(obs("jadro.js?v=1"), true);
  assert.equal(obs("", { mode: "navigate", referrer: S + "podglad/" }), true);
  assert.equal(obs("jadro.js", { referrer: "" }), true);
});
