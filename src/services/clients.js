import {
  addDoc,
  collection,
  deleteDoc,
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
import * as demo from "./demo";

const SUBCOLLECTIONS = ["measurements", "schedules", "payments"];

// Payments are newer than the other data; if the Firestore rules don't cover them yet,
// keep the rest of the app working instead of failing the whole page.
async function fetchPayments(clientId) {
  try {
    return await fetchSubcollection(clientId, "payments");
  } catch (error) {
    if (error.code !== "permission-denied") throw error;
    console.warn("Payments blocked by Firestore rules:", error.message);
    return [];
  }
}

async function fetchClientData(clientId) {
  const [measurements, schedules, payments] = await Promise.all([
    fetchSubcollection(clientId, "measurements"),
    fetchSubcollection(clientId, "schedules"),
    fetchPayments(clientId),
  ]);
  return { measurements, schedules, payments };
}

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
  if (demo.isDemo()) return demo.fetchClientsWithData();
  const clients = await fetchClients(uid);
  return Promise.all(
    clients.map(async (client) => ({
      ...client,
      ...(await fetchClientData(client.id)),
    }))
  );
}

// Returns null when the client doesn't exist or belongs to another coach.
export async function fetchClientWithData(clientId, uid) {
  if (demo.isDemo()) return demo.fetchClientWithData(clientId);
  const snap = await getDoc(doc(db, "clients", clientId));
  if (!snap.exists() || snap.data().ownerId !== uid) return null;
  return { id: snap.id, ...snap.data(), ...(await fetchClientData(clientId)) };
}

export function updateClient(clientId, data) {
  if (demo.isDemo()) return demo.updateClient(clientId, data);
  return updateDoc(doc(db, "clients", clientId), data);
}

export function addPayment(clientId, data) {
  if (demo.isDemo()) return demo.addPayment(clientId, data);
  return addDoc(collection(db, "clients", clientId, "payments"), {
    ...data,
    createdAt: serverTimestamp(),
  });
}

export function addClient(uid, data) {
  if (demo.isDemo()) return demo.addClient(data);
  return addDoc(collection(db, "clients"), {
    ...data,
    ownerId: uid,
    createdAt: serverTimestamp(),
  });
}

export function addMeasurement(clientId, data) {
  if (demo.isDemo()) return demo.addMeasurement(clientId, data);
  return addDoc(collection(db, "clients", clientId, "measurements"), {
    ...data,
    createdAt: serverTimestamp(),
  });
}

export function addSession(clientId, data) {
  if (demo.isDemo()) return demo.addSession(clientId, data);
  return addDoc(collection(db, "clients", clientId, "schedules"), {
    ...data,
    status: null,
    createdAt: serverTimestamp(),
  });
}

export function setSessionStatus(clientId, sessionId, status) {
  if (demo.isDemo()) return demo.setSessionStatus(clientId, sessionId, status);
  return updateDoc(doc(db, "clients", clientId, "schedules", sessionId), {
    status,
  });
}

// Fix or remove one measurement, session or payment of a client.
// collectionName: "measurements" | "schedules" | "payments"
export function updateRecord(clientId, collectionName, recordId, data) {
  if (demo.isDemo()) return demo.updateRecord(clientId, collectionName, recordId, data);
  return updateDoc(doc(db, "clients", clientId, collectionName, recordId), data);
}

export function deleteRecord(clientId, collectionName, recordId) {
  if (demo.isDemo()) return demo.deleteRecord(clientId, collectionName, recordId);
  return deleteDoc(doc(db, "clients", clientId, collectionName, recordId));
}

// Firestore doesn't delete subcollections with their parent, so remove them first.
export async function deleteClientCompletely(clientId) {
  if (demo.isDemo()) return demo.deleteClientCompletely(clientId);
  const refs = [];
  for (const name of SUBCOLLECTIONS) {
    try {
      const snapshot = await getDocs(collection(db, "clients", clientId, name));
      snapshot.docs.forEach((d) => refs.push(d.ref));
    } catch (error) {
      if (name !== "payments" || error.code !== "permission-denied") throw error;
    }
  }
  refs.push(doc(db, "clients", clientId));

  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}
