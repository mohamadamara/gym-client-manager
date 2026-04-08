import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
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

  const [dayTitle, setDayTitle] = useState("");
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
      const snapshot = await getDocs(collection(db, "clients", clientId, "measurements"));
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setMeasurements(data);
    } catch (error) {
      console.error("Error fetching measurements:", error);
    }
  };

  const fetchSchedules = async () => {
    try {
      const snapshot = await getDocs(collection(db, "clients", clientId, "schedules"));
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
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
      await addDoc(collection(db, "clients", clientId, "measurements"), {
        height: height ? Number(height) : null,
        weight: weight ? Number(weight) : null,
        hip: hip ? Number(hip) : null,
        waist: waist ? Number(waist) : null,
        bmi: bmi ? Number(bmi) : null,
        createdAt: serverTimestamp(),
      });

      setHeight("");
      setWeight("");
      setHip("");
      setWaist("");
      setMessage("Measurement saved successfully.");
      fetchMeasurements();
    } catch (error) {
      console.error("Error saving measurement:", error);
      setMessage("Failed to save measurement.");
    }
  };

  const handleSaveSchedule = async () => {
    try {
      await addDoc(collection(db, "clients", clientId, "schedules"), {
        dayTitle,
        trainingFocus,
        trainingTime,
        notes: scheduleNotes,
        createdAt: serverTimestamp(),
      });

      setDayTitle("");
      setTrainingFocus("");
      setTrainingTime("");
      setScheduleNotes("");
      setMessage("Schedule saved successfully.");
      fetchSchedules();
    } catch (error) {
      console.error("Error saving schedule:", error);
      setMessage("Failed to save schedule.");
    }
  };

  return (
    <div style={styles.page}>
      <h1>Client Details</h1>

      {client && (
        <div style={styles.card}>
          <h2>{client.name}</h2>
          <p><strong>Age:</strong> {client.age ?? "--"}</p>
          <p><strong>Goal:</strong> {client.goal || "--"}</p>
          <p><strong>Notes:</strong> {client.notes || "--"}</p>
        </div>
      )}

      <div style={styles.card}>
        <h2>Add Measurement</h2>

        <input
          type="number"
          placeholder="Height (cm)"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          style={styles.input}
        />

        <input
          type="number"
          placeholder="Weight (kg)"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          style={styles.input}
        />

        <input
          type="number"
          placeholder="Hip"
          value={hip}
          onChange={(e) => setHip(e.target.value)}
          style={styles.input}
        />

        <input
          type="number"
          placeholder="Waist"
          value={waist}
          onChange={(e) => setWaist(e.target.value)}
          style={styles.input}
        />

        <div style={styles.infoBox}>
          <strong>BMI:</strong> {bmi || "--"}
        </div>

        <button style={styles.button} onClick={handleSaveMeasurement}>
          Save Measurement
        </button>
      </div>

      <div style={styles.card}>
        <h2>Add Training Schedule</h2>

        <input
          type="text"
          placeholder="Day / Title"
          value={dayTitle}
          onChange={(e) => setDayTitle(e.target.value)}
          style={styles.input}
        />

        <input
          type="text"
          placeholder="Training Focus (example: Legs)"
          value={trainingFocus}
          onChange={(e) => setTrainingFocus(e.target.value)}
          style={styles.input}
        />

        <input
          type="text"
          placeholder="Training Time / Hours"
          value={trainingTime}
          onChange={(e) => setTrainingTime(e.target.value)}
          style={styles.input}
        />

        <textarea
          placeholder="Notes"
          value={scheduleNotes}
          onChange={(e) => setScheduleNotes(e.target.value)}
          style={styles.textarea}
        />

        <button style={styles.button} onClick={handleSaveSchedule}>
          Save Schedule
        </button>
      </div>

      {message && <p style={styles.message}>{message}</p>}

      <div style={styles.card}>
        <h2>Measurements</h2>
        {measurements.length === 0 ? (
          <p>No measurements yet.</p>
        ) : (
          measurements.map((item) => (
            <div key={item.id} style={styles.itemBox}>
              <p><strong>Height:</strong> {item.height ?? "--"} cm</p>
              <p><strong>Weight:</strong> {item.weight ?? "--"} kg</p>
              <p><strong>Hip:</strong> {item.hip ?? "--"}</p>
              <p><strong>Waist:</strong> {item.waist ?? "--"}</p>
              <p><strong>BMI:</strong> {item.bmi ?? "--"}</p>
            </div>
          ))
        )}
      </div>

      <div style={styles.card}>
        <h2>Training Schedule</h2>
        {schedules.length === 0 ? (
          <p>No schedules yet.</p>
        ) : (
          schedules.map((item) => (
            <div key={item.id} style={styles.itemBox}>
              <p><strong>Day:</strong> {item.dayTitle || "--"}</p>
              <p><strong>Focus:</strong> {item.trainingFocus || "--"}</p>
              <p><strong>Time:</strong> {item.trainingTime || "--"}</p>
              <p><strong>Notes:</strong> {item.notes || "--"}</p>
            </div>
          ))
        )}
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
  heroCard: {
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    borderRadius: "24px",
    padding: "32px",
    marginBottom: "24px",
    boxShadow: "0 10px 30px rgba(37, 99, 235, 0.25)",
  },
  heroTitle: {
    margin: 0,
    fontSize: "32px",
    fontWeight: "700",
  },
  heroSubtitle: {
    marginTop: "10px",
    fontSize: "16px",
    opacity: 0.95,
    maxWidth: "650px",
    lineHeight: 1.6,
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
    marginBottom: "16px",
    color: "#0f172a",
    fontSize: "22px",
  },
  input: {
    width: "100%",
    padding: "14px 16px",
    marginBottom: "14px",
    borderRadius: "14px",
    border: "1px solid #dbeafe",
    background: "#f8fafc",
    fontSize: "15px",
    outline: "none",
  },
  textarea: {
    width: "100%",
    padding: "14px 16px",
    marginBottom: "14px",
    borderRadius: "14px",
    border: "1px solid #dbeafe",
    background: "#f8fafc",
    minHeight: "110px",
    fontSize: "15px",
    outline: "none",
    resize: "vertical",
  },
  button: {
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    border: "none",
    borderRadius: "14px",
    padding: "14px 22px",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    boxShadow: "0 8px 18px rgba(37, 99, 235, 0.22)",
  },
  message: {
    marginBottom: "14px",
    color: "#16a34a",
    fontWeight: "600",
  },
  emptyText: {
    color: "#64748b",
  },
  clientGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "18px",
  },
  link: {
    textDecoration: "none",
    color: "inherit",
  },
  clientCard: {
    background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
    border: "1px solid #e2e8f0",
    borderRadius: "20px",
    padding: "18px",
    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.06)",
    transition: "0.2s ease",
  },
  clientHeader: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "14px",
  },
  avatar: {
    width: "48px",
    height: "48px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "700",
    fontSize: "18px",
    flexShrink: 0,
  },
  clientName: {
    margin: 0,
    color: "#0f172a",
    fontSize: "18px",
  },
  clientAge: {
    margin: "4px 0 0 0",
    color: "#64748b",
    fontSize: "14px",
  },
  clientInfoBox: {
    background: "#f8fafc",
    borderRadius: "14px",
    padding: "12px",
    color: "#334155",
    fontSize: "14px",
    lineHeight: 1.6,
  },
  openText: {
    marginTop: "14px",
    color: "#2563eb",
    fontWeight: "600",
    fontSize: "14px",
  },
};
export default ClientDetailsPage;