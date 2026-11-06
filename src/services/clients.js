import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";

const SUBCOLLECTIONS = ["measurements", "schedules"];

export async function fetchClients(uid) {
  const q = query(collection(db, "clients"), where("ownerId", "==", uid));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchSubcollection(clientId, name) {
  const snapshot = await getDocs(collection(db, "clients", clientId, name));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchClientsWithData(uid) {
  const clients = await fetchClients(uid);
  return Promise.all(
    clients.map(async (client) => {
      const [measurements, schedules] = await Promise.all(
        SUBCOLLECTIONS.map((name) => fetchSubcollection(client.id, name))
      );
      return { ...client, measurements, schedules };
    })
  );
}

// Returns null when the client doesn't exist or belongs to another coach.
export async function fetchClientWithData(clientId, uid) {
  const snap = await getDoc(doc(db, "clients", clientId));
  if (!snap.exists() || snap.data().ownerId !== uid) return null;
  const [measurements, schedules] = await Promise.all(
    SUBCOLLECTIONS.map((name) => fetchSubcollection(clientId, name))
  );
  return { id: snap.id, ...snap.data(), measurements, schedules };
}

export function addClient(uid, data) {
  return addDoc(collection(db, "clients"), {
    ...data,
    ownerId: uid,
    createdAt: serverTimestamp(),
  });
}

export function addMeasurement(clientId, data) {
  return addDoc(collection(db, "clients", clientId, "measurements"), {
    ...data,
    createdAt: serverTimestamp(),
  });
}

export function addSession(clientId, data) {
  return addDoc(collection(db, "clients", clientId, "schedules"), {
    ...data,
    status: null,
    createdAt: serverTimestamp(),
  });
}

export function setSessionStatus(clientId, sessionId, status) {
  return updateDoc(doc(db, "clients", clientId, "schedules", sessionId), {
    status,
  });
}

// Firestore doesn't delete subcollections with their parent, so remove them first.
export async function deleteClientCompletely(clientId) {
  const refs = [];
  for (const name of SUBCOLLECTIONS) {
    const snapshot = await getDocs(collection(db, "clients", clientId, name));
    snapshot.docs.forEach((d) => refs.push(d.ref));
  }
  refs.push(doc(db, "clients", clientId));

  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}
