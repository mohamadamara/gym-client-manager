import { addDays, fromDateKey, toDateKey } from "../utils/date";

// Demo mode: sample clients kept in memory only. Nothing is read from or written to Firebase.

const STORAGE_KEY = "client-tracker-demo";
export const DEMO_USER = { uid: "demo", email: "demo@client-tracker" };

let active = readFlag();
let store = null;

function readFlag() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function isDemo() {
  return active;
}

export function setDemo(on) {
  active = on;
  store = null;
  try {
    if (on) sessionStorage.setItem(STORAGE_KEY, "1");
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: demo still works for this tab until reload.
  }
}

// Same shape as a Firestore Timestamp, as far as the app uses it.
function timestamp(date) {
  return { seconds: Math.floor(date.getTime() / 1000), toDate: () => date };
}

let nextId = 1;
const newId = () => `demo-${nextId++}`;

function buildSampleData() {
  const today = new Date();
  const key = (offset) => toDateKey(addDays(today, offset));

  const measurement = (daysAgo, weight, height, waist, hip, chest, hands, stomach) => ({
    id: newId(),
    height,
    weight,
    waist,
    hip,
    chest,
    hands,
    stomach,
    bmi: Number((weight / (height / 100) ** 2).toFixed(1)),
    createdAt: timestamp(addDays(today, -daysAgo)),
  });

  const session = (offset, trainingFocus, trainingTime, status = null, notes = "") => ({
    id: newId(),
    date: key(offset),
    trainingFocus,
    trainingTime,
    status,
    notes,
  });

  // endOffset: days from today until the paid month ends (negative = already ended)
  const payment = (endOffset, amount, paidOffset) => {
    const periodEnd = key(endOffset);
    const start = fromDateKey(periodEnd);
    start.setMonth(start.getMonth() - 1);
    start.setDate(start.getDate() + 1);
    const periodStart = toDateKey(start);
    return {
      id: newId(),
      amount,
      periodStart,
      periodEnd,
      paidAt: paidOffset == null ? periodStart : key(paidOffset),
    };
  };

  const client = (data) => ({
    id: newId(),
    ownerId: DEMO_USER.uid,
    notes: "",
    nextMeetingDate: "",
    nextMeetingTime: "",
    measurements: [],
    schedules: [],
    payments: [],
    ...data,
  });

  return [
    client({
      name: "أحمد خليل",
      age: 32,
      goal: "نزول وزن",
      phone: "050-000-0001",
      monthlyFee: 250,
      notes: "إصابة قديمة في الركبة اليسرى، تجنب القفز.",
      payments: [payment(-39, 250), payment(-8, 250)],
      measurements: [
        measurement(120, 92, 178, 104, 108, 110, 36, 106),
        measurement(90, 90.4, 178, 101, 107, 109, 36, 103),
        measurement(60, 88.1, 178, 98, 105, 108, 35.5, 100),
        measurement(30, 86.2, 178, 96, 104, 107, 35.5, 97),
        measurement(6, 84.5, 178, 93, 102, 106, 35, 94),
      ],
      schedules: [
        session(-16, "أرجل", "18:00", "done", "سكوات 4×10، رفعة مميتة رومانية"),
        session(-14, "صدر", "18:00", "done"),
        session(-11, "ظهر", "18:00", "missed", "اعتذر بسبب العمل"),
        session(-9, "كارديو", "18:00", "done", "30 دقيقة مشي سريع"),
        session(-7, "أكتاف", "18:00", "done"),
        session(-4, "جسم كامل", "18:00", "done"),
        session(-2, "أرجل", "18:00", null),
        session(0, "صدر", "18:00", null, "زيادة وزن البنش 2.5 كغ"),
        session(3, "ظهر", "18:00"),
      ],
    }),
    client({
      name: "سارة يوسف",
      age: 27,
      goal: "بناء عضل وشد الجسم",
      phone: "050-000-0002",
      monthlyFee: 300,
      payments: [payment(-29, 300), payment(2, 300)],
      measurements: [
        measurement(75, 61, 165, 72, 96, 88, 27, 74),
        measurement(45, 61.8, 165, 71, 97, 89, 27.5, 73),
        measurement(15, 62.5, 165, 70, 98, 90, 28, 71),
      ],
      schedules: [
        session(-12, "أرجل", "10:00", "done"),
        session(-10, "ظهر", "10:00", "done"),
        session(-8, "أكتاف", "10:00", "done"),
        session(-5, "أرجل", "10:00", "done"),
        session(-3, "ذراعين", "10:00", "done"),
        session(0, "بطن", "10:00", "done"),
        session(2, "أرجل", "10:00"),
        session(4, "ظهر", "10:00"),
      ],
    }),
    client({
      name: "محمد ناصر",
      age: 41,
      goal: "تحسين اللياقة",
      phone: "050-000-0003",
      monthlyFee: 250,
      payments: [payment(-10, 250), payment(20, 250, -2)],
      measurements: [
        measurement(50, 79, 172, 92, 99, 101, 33, 90),
        measurement(20, 77.8, 172, 90, 98, 101, 33, 88),
      ],
      schedules: [
        session(-6, "كارديو", "07:00", "done"),
        session(-4, "جسم كامل", "07:00", "done"),
        session(-1, "كارديو", "07:00", null),
        session(1, "جسم كامل", "07:00"),
        session(5, "كارديو", "07:00"),
      ],
    }),
    client({
      name: "ليان عمر",
      age: 23,
      goal: "نزول وزن",
      phone: "050-000-0004",
      monthlyFee: 200,
      payments: [payment(0, 200)],
      measurements: [
        measurement(28, 70, 160, 80, 102, 92, 29, 84),
        measurement(4, 68.4, 160, 78, 101, 91, 28.5, 81),
      ],
      schedules: [
        session(-5, "كارديو", "17:00", "done"),
        session(-3, "أرجل", "17:00", "missed"),
        session(0, "جسم كامل", "17:00", null),
        session(2, "كارديو", "17:00"),
      ],
    }),
    client({
      name: "يوسف حسن",
      age: 35,
      goal: "بناء عضل",
      phone: "",
      monthlyFee: 250,
      payments: [payment(-3, 250)],
      measurements: [measurement(40, 74, 180, 84, 95, 100, 34, 82)],
      schedules: [
        session(-8, "صدر", "20:00", "done"),
        session(-6, "ظهر", "20:00", "missed"),
        session(-3, "أرجل", "20:00", null),
      ],
    }),
    client({
      name: "رامي سليم",
      age: 29,
      goal: "بداية جديدة",
      phone: "050-000-0006",
      monthlyFee: 250,
      notes: "متدرب جديد، الموعد الأول للتقييم.",
      nextMeetingDate: key(1),
      nextMeetingTime: "19:00",
    }),
  ];
}

function getStore() {
  if (!store) store = buildSampleData();
  return store;
}

function findClient(clientId) {
  return getStore().find((c) => c.id === clientId);
}

// Pages update their own state, so hand out copies, never the store itself.
function copyClient(client) {
  return {
    ...client,
    measurements: [...client.measurements],
    schedules: client.schedules.map((s) => ({ ...s })),
    payments: client.payments.map((p) => ({ ...p })),
  };
}

export async function fetchClientsWithData() {
  return getStore().map(copyClient);
}

export async function fetchClientWithData(clientId) {
  const client = findClient(clientId);
  return client ? copyClient(client) : null;
}

export async function addClient(data) {
  getStore().push({
    id: newId(),
    ownerId: DEMO_USER.uid,
    ...data,
    createdAt: timestamp(new Date()),
    measurements: [],
    schedules: [],
    payments: [],
  });
}

export async function updateClient(clientId, data) {
  Object.assign(findClient(clientId), data);
}

export async function addMeasurement(clientId, data) {
  findClient(clientId).measurements.push({
    id: newId(),
    ...data,
    createdAt: timestamp(new Date()),
  });
}

export async function addSession(clientId, data) {
  findClient(clientId).schedules.push({ id: newId(), ...data, status: null });
}

export async function setSessionStatus(clientId, sessionId, status) {
  const session = findClient(clientId).schedules.find((s) => s.id === sessionId);
  session.status = status;
}

export async function addPayment(clientId, data) {
  findClient(clientId).payments.push({ id: newId(), ...data });
}

// The store keeps sessions under "schedules", like Firestore.
export async function updateRecord(clientId, collectionName, recordId, data) {
  const record = findClient(clientId)[collectionName].find((r) => r.id === recordId);
  Object.assign(record, data);
}

export async function deleteRecord(clientId, collectionName, recordId) {
  const client = findClient(clientId);
  client[collectionName] = client[collectionName].filter((r) => r.id !== recordId);
}

export async function deleteClientCompletely(clientId) {
  store = getStore().filter((c) => c.id !== clientId);
}
