import { db, collection, doc, deleteDoc, getDocs, onSnapshot, serverTimestamp, setDoc, writeBatch } from "./firebase.js";
import { demoCode, demoStore } from "./demo.js";

export function openSession(code, id) {
  if (code === demoCode) return demoStore;
  const path = ["workspaces", code, "sessions", id];
  return {
    watch: (kind, next, fail) => kind === "session"
      ? onSnapshot(doc(db, ...path), (d) => next(d.exists() ? d.data() : null), fail)
      : onSnapshot(collection(db, ...path, kind), (s) => next(s.docs.map((d) => ({ ...d.data(), id: d.id }))), fail),
    patch: (value) => setDoc(doc(db, ...path), value, { merge: true }),
    save: (kind, key, { id: _, ...value }) => setDoc(doc(db, ...path, kind, key), { ...value, updatedAt: serverTimestamp() }, { merge: true }),
    remove: (kind, key) => deleteDoc(doc(db, ...path, kind, key)),
    newId: () => doc(collection(db, ...path, "reports")).id,
  };
}

export async function deleteSession(code, id, fail) {
  const path = ["workspaces", code, "sessions", id];
  const found = await Promise.all(["teams", "reports"].map((kind) => getDocs(collection(db, ...path, kind))));
  const refs = [...found.flatMap((s) => s.docs.map((d) => d.ref)), doc(db, ...path)];
  for (let i = 0; i < refs.length; i += 500) {
    const batch = writeBatch(db);
    refs.slice(i, i + 500).forEach((ref) => batch.delete(ref));
    batch.commit().catch(fail);
  }
}
