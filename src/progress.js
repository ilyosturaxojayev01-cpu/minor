// Daraja/unvon saqlash: Firestore (akkaunt bo'yicha) + brauzerda zaxira nusxa. Qaysi biri yangi bo'lsa, o'sha ishlatiladi.
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

const key = (uid, pid) => `ps_progress_${uid}_${pid}`;
export const readLocal = (uid, pid) => { try { return JSON.parse(localStorage.getItem(key(uid, pid))); } catch { return null; } };
export const writeLocal = (uid, pid, data) => { try { localStorage.setItem(key(uid, pid), JSON.stringify(data)); } catch {} };

export async function loadProgress(uid, pid) {
  let remote = null, err = null;
  try { const s = await getDoc(doc(db, "users", uid)); remote = s.exists() ? s.data().progress?.[pid] || null : null; } catch (e) { err = e; }
  const local = readLocal(uid, pid);
  const best = !remote ? local : !local ? remote : (local.updatedAt || 0) > (remote.updatedAt || 0) ? local : remote;
  return { data: best, err };
}
export async function saveProgress(uid, pid, data) {
  const clean = JSON.parse(JSON.stringify(data)); // Firestore undefined qiymatni qabul qilmaydi
  writeLocal(uid, pid, clean);
  try { await setDoc(doc(db, "users", uid), { progress: { [pid]: clean } }, { merge: true }); return null; } catch (e) { console.error("Firestore saqlash xatosi:", e); return e; }
}
