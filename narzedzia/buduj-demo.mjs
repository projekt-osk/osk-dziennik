// Buduje wersję demonstracyjną: src-demo/ → demo/ (https://projekt-osk.github.io/osk-dziennik/demo/).
// Projekt Firebase testowy (osk-test-3c32a), dane tylko w gałęzi demo/dane/* – oddzielone od /test/ i od produkcji.
// Uruchom z katalogu repo: node narzedzia/buduj-demo.mjs. Nie rusza src/, test/ ani plików produkcji.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), SRC = join(ROOT, "src-demo"), OUT = join(ROOT, "demo");
const czyt = (f) => readFileSync(join(SRC, f), "utf8");
const BUILD = /const BUILD="([^"]+)"/.exec(czyt("jadro.js"))[1];
const XLSX_URL = /const XLSX_URL="([^"]+)"/.exec(czyt("kopia.js"))[1];
const firebase = {
  apiKey: "AIzaSyAbvV2cyX-dSQzj4def4l0bNYQE8UA83ck",
  authDomain: "osk-test-3c32a.firebaseapp.com",
  projectId: "osk-test-3c32a",
  storageBucket: "osk-test-3c32a.firebasestorage.app",
  messagingSenderId: "222503608448",
  appId: "1:222503608448:web:ef9f3942bf8559880cc665"
};
const BAR = '<div class="testbar" style="background:#FFD21F;color:#1B1B1B;text-align:center;font:700 13px/1.2 sans-serif;padding:5px 8px">DEMO – dane testowe, osoby zmyślone</div>' +
  '<style>.ktabs{top:calc(env(safe-area-inset-top,0px) + 84px)!important}</style>';
const PLIKI = ["style.css", "jadro.js", "baza.js", "widoki-karta.js", "widoki-ekrany.js", "tydzien-pdf.js", "tryb-generator.js",
  "wiadomosci-arkusz.js", "kopia.js", "demo.js", "zdarzenia.js", "firebase.js", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];

mkdirSync(OUT, { recursive: true });
for (const f of PLIKI) copyFileSync(join(SRC, f.startsWith("icon") ? join("ikony", f) : f), join(OUT, f));
writeFileSync(join(OUT, "konfig.js"), `/* generowany przez narzedzia/buduj-demo.mjs – nie edytuj */\nwindow.OSK_KONFIG=${JSON.stringify({ srodowisko: "demo", firebase })};\n`);
const sub = (s) => s.replaceAll("{{BUILD}}", BUILD).replaceAll("{{SRODOWISKO}}", "demo").replaceAll("{{NAZWA}}", "OSK demo")
  .replaceAll("{{TYTUL}}", "OSK – dziennik instruktora (DEMO)").replaceAll("{{KOLOR}}", "#0D51B3").replace("{{TEST_BAR}}", BAR);
const cache = ["./", "./index.html", "./konfig.js", "./manifest.webmanifest", ...PLIKI.map((f) => "./" + f)];
const wyj = {
  "index.html": sub(czyt("index.html")),
  "manifest.webmanifest": sub(czyt("manifest.webmanifest")),
  "sw.js": sub(czyt("sw.js")).replace("[/*PLIKI*/]", JSON.stringify(cache)).replace("{{XLSX}}", XLSX_URL).replace("{{POMIN}}", "")
};
for (const [f, t] of Object.entries(wyj)) {
  const zn = t.match(/\{\{[A-Z_]+\}\}/);
  if (zn) throw new Error(f + ": nie podmieniono " + zn[0]);
  writeFileSync(join(OUT, f), t);
}
console.log(`demo: ./demo – BUILD ${BUILD}, plików: ${PLIKI.length + 4}`);
