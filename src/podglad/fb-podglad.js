/* podglad/fb-podglad.js – P-045: logowanie e-mail + hasło (konto przełożonej zakłada instruktor w konsoli Firebase)
   i odczyt WYŁĄCZNIE kolekcji pg_jazdy i pg_kursanci. Bez zapisu, bez rejestracji, bez resetu hasła.
   Konfiguracja projektu z ../konfig.js (prod/test). Udostępnia window.pgFb: onUser, login, logout, listen. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, setPersistence, browserLocalPersistence, onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const K = window.OSK_KONFIG;
const app = initializeApp(K.firebase, "podglad");
const auth = getAuth(app);
const db = getFirestore(app); // pamięć tylko w karcie (bez trwałej kopii na urządzeniu przełożonej)

const dec = (v) => {
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") {
    const ks = Object.keys(v);
    if (ks.length === 1 && ks[0] === "_a" && Array.isArray(v._a)) return v._a.map(dec);
    const o = {}; for (const k of ks) o[k] = dec(v[k]); return o;
  }
  return v;
};
const DOZWOLONE = ["pg_jazdy", "pg_kursanci"];
let user = null, gotowy = false;
const sl = [];
window.pgFb = {
  srodowisko: K.srodowisko,
  onUser: (fn) => { sl.push(fn); if (gotowy) fn(user); },
  login: (email, haslo) => signInWithEmailAndPassword(auth, email, haslo),
  logout: () => signOut(auth),
  listen: (c, ok, fail) => {
    if (!DOZWOLONE.includes(c)) throw new Error("niedozwolona kolekcja");
    return onSnapshot(collection(db, c), (s) => ok(s.docs.map((d) => ({ id: d.id, ...dec(d.data()) }))), fail);
  }
};
(async () => {
  try { await setPersistence(auth, browserLocalPersistence); } catch (e) { console.warn(e); }
  onAuthStateChanged(auth, (u) => { gotowy = true; user = u ? { uid: u.uid, email: u.email || "" } : null; sl.forEach((f) => f(user)); });
})();
dispatchEvent(new Event("pg-fb"));
