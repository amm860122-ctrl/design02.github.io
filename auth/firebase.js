import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, runTransaction, serverTimestamp, collection, query, orderBy, limit, startAfter, getDocs, getCountFromServer } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Firebase browser configuration (not a service-account key).
const config = {
  apiKey: "AIzaSyDu0txrqznhEsPJXdopffp7XpJS7TjC2gU",
  authDomain: "sup01-93541.firebaseapp.com",
  projectId: "sup01-93541",
  storageBucket: "sup01-93541.firebasestorage.app",
  messagingSenderId: "578803853624",
  appId: "1:578803853624:web:8ddd670a041a70b1a679cd",
  measurementId: "G-BYL64HNEDX"
};
const app = initializeApp(config, "design02");
export const auth = getAuth(app);
export const db = getFirestore(app);
export { doc, getDoc, collection, query, orderBy, limit, startAfter, getDocs, getCountFromServer, onAuthStateChanged };
export const base = new URL("../", import.meta.url);
export const urlFor = path => new URL(path, base).href;

export function safeNext(candidate) {
  try {
    const u = new URL(candidate || urlFor("index.html"), base);
    if (u.origin === base.origin && u.pathname.startsWith(base.pathname)
      && u.pathname !== new URL("login.html", base).pathname
      && (u.pathname === base.pathname || u.pathname.endsWith(".html"))) return u.href;
  } catch {}
  return urlFor("index.html");
}
export function loginURL(next) {
  const u = new URL("login.html", base);
  u.searchParams.set("next", safeNext(next));
  return u.href;
}
export async function googleLogin() {
  await setPersistence(auth, browserLocalPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt: "select_account"});
  return signInWithPopup(auth, provider);
}
export async function logout() { await signOut(auth); }
export function errorText(error) {
  const messages = {
    "auth/unauthorized-domain": "這個網站網域尚未加入 Firebase 授權網域。",
    "auth/operation-not-allowed": "Firebase 尚未啟用 Google 登入。",
    "auth/popup-blocked": "彈出視窗被封鎖，請允許彈出視窗後，再按一次 Google 登入。",
    "auth/popup-closed-by-user": "已關閉 Google 登入視窗，請重新登入。",
    "auth/cancelled-popup-request": "請完成已開啟的登入視窗。",
    "auth/network-request-failed": "網路連線失敗，請檢查網路並重試。",
    "permission-denied": "資料庫尚未設定正確權限，請聯絡管理員。",
    "unavailable": "資料庫暫時無法連線，請稍後重試。"
  };
  return messages[error?.code] || "登入驗證暫時無法完成，請重新整理或聯絡管理員。";
}
function deviceKind() {
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet/i.test(ua) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1)) return "平板";
  if (/iPhone|Android|Mobile/i.test(ua)) return "手機";
  return "電腦";
}
// One append-only receipt for each Firebase authentication timestamp. A normal
// page refresh or token renewal does not create a new event. Server rules verify
// the token identity, authentication time and write time.
const sessionPromises = new Map();
export async function recordSession(user) {
  if (!user) throw new Error("No authenticated user");
  const token = await user.getIdTokenResult();
  const c = token.claims;
  if (c.firebase?.sign_in_provider !== "google.com" || c.email_verified !== true || typeof c.email !== "string")
    throw Object.assign(new Error("Verified Google account required"), {code:"auth/operation-not-allowed"});
  const authTime = Number(c.auth_time);
  if (!Number.isSafeInteger(authTime) || authTime <= 0) throw new Error("Invalid authentication time");
  const id = user.uid + "_" + authTime;
  if (sessionPromises.has(id)) return sessionPromises.get(id);
  const job = (async () => {
    const eventRef = doc(db, "loginLogs", id);
    const memberRef = doc(db, "members", user.uid);
    const identity = {uid:user.uid, email:c.email, name:typeof c.name === "string" ? c.name : ""};
    await runTransaction(db, async tx => {
      const event = await tx.get(eventRef);
      if (event.exists()) return;
      const member = await tx.get(memberRef);
      tx.set(eventRef, {...identity, authTime, recordedAt:serverTimestamp(), device:deviceKind()});
      if (!member.exists()) {
        tx.set(memberRef, {...identity, firstAuthTime:authTime, lastAuthTime:authTime, updatedAt:serverTimestamp()});
      } else if (authTime >= member.data().lastAuthTime) {
        tx.set(memberRef, {...identity, firstAuthTime:member.data().firstAuthTime, lastAuthTime:authTime, updatedAt:serverTimestamp()});
      }
    });
  })();
  sessionPromises.set(id, job);
  try { await job; } catch (e) { sessionPromises.delete(id); throw e; }
}
export async function isAdmin(user) {
  if (!user) return false;
  const s = await getDoc(doc(db, "admins", user.uid));
  return s.exists() && s.data().enabled === true;
}
