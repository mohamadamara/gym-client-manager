import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { db } from "../services/firebase";
import {
  doc,
  getDoc,
  addDoc,
  collection,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";

function ClientDetailsPage() {
  const { clientId } = useParams();
  const [client, setClient] = useState(null);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [hip, setHip] = useState("");
  const [waist, setWaist] = useState("");
  const [chest, setChest] = useState("");
  const [hands, setHands] = useState("");
  const [stomach, setStomach] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [trainingFocus, setTrainingFocus] = useState("");
  const [trainingTime, setTrainingTime] = useState("");
  const [scheduleNotes, setScheduleNotes] = useState("");
  const [measurements, setMeasurements] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchClient();
    fetchMeasurements();
    fetchSchedules();
  }, [clientId]);

  const fetchClient = async () => {
    try {
      const docRef = doc(db, "clients", clientId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setClient({ id: docSnap.id, ...docSnap.data() });
      }
    } catch (error) {
      console.error("Error fetching client:", error);
    }
  };

  const fetchMeasurements = async () => {
    try {
      const snapshot = await getDocs(
        collection(db, "clients", clientId, "measurements")
      );
      const data = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setMeasurements(data);
    } catch (error) {
      console.error("Error fetching measurements:", error);
    }
  };

  const fetchSchedules = async () => {
    try {
      const snapshot = await getDocs(
        collection(db, "clients", clientId, "schedules")
      );
      const data = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setSchedules(data);
    } catch (error) {
      console.error("Error fetching schedules:", error);
    }
  };

  const bmi = (() => {
    const w = parseFloat(weight);
    const h = parseFloat(height) / 100;
    if (!w || !h) return "";
    return (w / (h * h)).toFixed(2);
  })();

  const handleSaveMeasurement = async () => {
    try {
      if (!height || !weight) {
        setMessage("الرجاء إدخال الطول والوزن.");
        return;
      }
      await addDoc(collection(db, "clients", clientId, "measurements"), {
        height: Number(height),
        weight: Number(weight),
        hip: hip ? Number(hip) : null,
        waist: waist ? Number(waist) : null,
        chest: chest ? Number(chest) : null,
        hands: hands ? Number(hands) : null,
        stomach: stomach ? Number(stomach) : null,
        bmi: bmi ? Number(bmi) : null,
        createdAt: serverTimestamp(),
      });
      setHeight("");
      setWeight("");
      setHip("");
      setWaist("");
      setChest("");
      setHands("");
      setStomach("");
      setMessage("تم حفظ القياسات بنجاح.");
      fetchMeasurements();
    } catch (error) {
      console.error("Error saving measurement:", error);
      setMessage("فشل في حفظ القياسات.");
    }
  };

  const handleSaveSchedule = async () => {
    try {
      if (!scheduleDate || !trainingFocus) {
        setMessage("الرجاء تحديد التاريخ ونوع التدريب.");
        return;
      }
      await addDoc(collection(db, "clients", clientId, "schedules"), {
        date: scheduleDate,
        trainingFocus,
        trainingTime,
        notes: scheduleNotes,
        createdAt: serverTimestamp(),
      });
      setScheduleDate("");
      setTrainingFocus("");
      setTrainingTime("");
      setScheduleNotes("");
      setMessage("تم حفظ جلسة التدريب بنجاح.");
      fetchSchedules();
    } catch (error) {
      console.error("Error saving schedule:", error);
      setMessage("فشل في حفظ جلسة التدريب.");
    }
  };

  const sortedSchedules = [...schedules].sort((a, b) => {
    if (!a.date) return 1;
    if (!b.date) return -1;
    const dateA = new Date(a.date + "T00:00:00").getTime();
    const dateB = new Date(b.date + "T00:00:00").getTime();
    return dateA - dateB;
  });

  const sortedMeasurements = [...measurements].sort((a, b) => {
    if (!a.createdAt) return 1;
    if (!b.createdAt) return -1;
    const secA = a.createdAt.seconds ?? 0;
    const secB = b.createdAt.seconds ?? 0;
    return secA - secB;
  });

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <Link to="/clients" style={styles.backButton}>
          → العودة إلى العملاء
        </Link>

        {client && (
          <div style={styles.heroCard}>
            <h1 style={styles.heroTitle}>{client.name}</h1>
            <p style={styles.heroSubtitle}>
              العمر: {client.age ?? "--"} | الهدف: {client.goal || "--"}
            </p>
            <p style={styles.heroNotes}>
              {client.notes || "لا توجد ملاحظات بعد."}
            </p>
          </div>
        )}

        {message && <p style={styles.message}>{message}</p>}

        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>إضافة قياسات</h2>
          <div style={styles.formGrid}>
            <input
              type="number"
              placeholder="الطول (سم)"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              style={styles.input}
            />
            <input
              type="number"
              placeholder="الوزن (كغ)"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              style={styles.input}
            />
            <input
              type="number"
              placeholder="الورك"
              value={hip}
              onChange={(e) => setHip(e.target.value)}
              style={styles.input}
            />
            <input
              type="number"
              placeholder="الخصر"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              style={styles.input}
            />
            <input
              type="number"
              placeholder="الصدر"
              value={chest}
              onChange={(e) => setChest(e.target.value)}
              style={styles.input}
            />
            <input
              type="number"
              placeholder="الذراعين"
              value={hands}
              onChange={(e) => setHands(e.target.value)}
              style={styles.input}
            />
            <input
              type="number"
              placeholder="البطن"
              value={stomach}
              onChange={(e) => setStomach(e.target.value)}
              style={styles.input}
            />
          </div>
          <div style={styles.bmiBox}>
            <strong>مؤشر كتلة الجسم:</strong> {bmi || "--"}
          </div>
          <button style={styles.button} onClick={handleSaveMeasurement}>
            حفظ القياسات
          </button>
        </div>

        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>إضافة يوم تدريب</h2>
          <div style={styles.formGrid}>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              style={styles.input}
            />
            <input
              type="text"
              placeholder="نوع التدريب (مثال: أرجل)"
              value={trainingFocus}
              onChange={(e) => setTrainingFocus(e.target.value)}
              style={styles.input}
            />
            <input
              type="text"
              placeholder="وقت التدريب / الساعات"
              value={trainingTime}
              onChange={(e) => setTrainingTime(e.target.value)}
              style={styles.input}
            />
            <textarea
              placeholder="ملاحظات"
              value={scheduleNotes}
              onChange={(e) => setScheduleNotes(e.target.value)}
              style={styles.textarea}
            />
          </div>
          <button style={styles.button} onClick={handleSaveSchedule}>
            حفظ يوم التدريب
          </button>
        </div>

        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>جدول التدريب</h2>
          {sortedSchedules.length === 0 ? (
            <p style={styles.emptyText}>لا توجد أيام تدريب بعد.</p>
          ) : (
            <div style={styles.scheduleGrid}>
              {sortedSchedules.map((item) => (
                <div key={item.id} style={styles.scheduleCard}>
                  <div style={styles.scheduleDate}>{item.date || "--"}</div>
                  <div style={styles.scheduleFocus}>
                    {item.trainingFocus || "--"}
                  </div>
                  <div style={styles.scheduleTime}>
                    الوقت: {item.trainingTime || "--"}
                  </div>
                  <div style={styles.scheduleNotes}>
                    {item.notes || "لا توجد ملاحظات"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>القياسات</h2>
          {sortedMeasurements.length === 0 ? (
            <p style={styles.emptyText}>لا توجد قياسات بعد.</p>
          ) : (
            <div style={styles.measurementsGrid}>
              {sortedMeasurements.map((item) => (
                <div key={item.id} style={styles.measurementCard}>
                  <p style={styles.measureText}>
                    <strong>الطول:</strong> {item.height ?? "--"} سم
                  </p>
                  <p style={styles.measureText}>
                    <strong>الوزن:</strong> {item.weight ?? "--"} كغ
                  </p>
                  <p style={styles.measureText}>
                    <strong>الورك:</strong> {item.hip ?? "--"}
                  </p>
                  <p style={styles.measureText}>
                    <strong>الخصر:</strong> {item.waist ?? "--"}
                  </p>
                  <p style={styles.measureText}>
                    <strong>الصدر:</strong> {item.chest ?? "--"}
                  </p>
                  <p style={styles.measureText}>
                    <strong>الذراعين:</strong> {item.hands ?? "--"}
                  </p>
                  <p style={styles.measureText}>
                    <strong>البطن:</strong> {item.stomach ?? "--"}
                  </p>
                  <p style={styles.measureText}>
                    <strong>مؤشر كتلة الجسم:</strong> {item.bmi ?? "--"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(180deg, #eef2ff 0%, #f8fafc 100%)",
    padding: "32px 20px",
  },
  container: {
    width: "100%",
    maxWidth: "1000px",
    margin: "0 auto",
  },
  backButton: {
    display: "inline-block",
    marginBottom: "18px",
    textDecoration: "none",
    color: "#2563eb",
    fontWeight: "700",
    fontSize: "15px",
  },
  heroCard: {
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    borderRadius: "24px",
    padding: "28px",
    marginBottom: "24px",
    boxShadow: "0 10px 30px rgba(37, 99, 235, 0.22)",
  },
  heroTitle: {
    margin: 0,
    fontSize: "32px",
    fontWeight: "700",
  },
  heroSubtitle: {
    marginTop: "10px",
    marginBottom: "10px",
    fontSize: "16px",
    opacity: 0.95,
  },
  heroNotes: {
    margin: 0,
    fontSize: "14px",
    lineHeight: 1.7,
    opacity: 0.95,
  },
  card: {
    background: "white",
    padding: "24px",
    borderRadius: "22px",
    marginBottom: "24px",
    boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
  },
  sectionTitle: {
    marginTop: 0,
    marginBottom: "18px",
    color: "#0f172a",
    fontSize: "22px",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
    marginBottom: "16px",
  },
  input: {
    width: "100%",
    padding: "14px 16px",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    fontSize: "15px",
    outline: "none",
  },
  textarea: {
    width: "100%",
    padding: "14px 16px",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    minHeight: "110px",
    fontSize: "15px",
    outline: "none",
    resize: "vertical",
    gridColumn: "1 / -1",
  },
  button: {
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    border: "none",
    borderRadius: "14px",
    padding: "14px 22px",
    fontSize: "15px",
    fontWeight: "700",
    cursor: "pointer",
    boxShadow: "0 8px 18px rgba(37, 99, 235, 0.22)",
  },
  bmiBox: {
    padding: "16px",
    borderRadius: "16px",
    background: "#eff6ff",
    color: "#1e3a8a",
    marginBottom: "16px",
    fontWeight: "700",
  },
  message: {
    marginBottom: "18px",
    color: "#16a34a",
    fontWeight: "700",
  },
  emptyText: {
    color: "#64748b",
  },
  scheduleGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "18px",
    marginTop: "16px",
  },
  scheduleCard: {
    background: "linear-gradient(180deg, #ffffff 0%, #eff6ff 100%)",
    border: "1px solid #bfdbfe",
    borderRadius: "18px",
    padding: "18px",
    minHeight: "180px",
    boxShadow: "0 8px 18px rgba(37, 99, 235, 0.08)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  scheduleDate: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#2563eb",
    marginBottom: "10px",
  },
  scheduleFocus: {
    fontSize: "20px",
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: "8px",
  },
  scheduleTime: {
    fontSize: "14px",
    color: "#475569",
    marginBottom: "10px",
  },
  scheduleNotes: {
    fontSize: "14px",
    color: "#334155",
    lineHeight: 1.6,
  },
  measurementsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "18px",
  },
  measurementCard: {
    background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "18px",
    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.06)",
  },
  measureText: {
    margin: "0 0 10px 0",
    fontSize: "14px",
    color: "#334155",
    lineHeight: 1.6,
  },
};

export default ClientDetailsPage;