import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { Link } from "react-router-dom";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";


function ClientsPage() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [goal, setGoal] = useState("");
  const [notes, setNotes] = useState("");
  const [clients, setClients] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const q = query(
        collection(db, "clients"),
        where("ownerId", "==", user.uid)
      );

      const snapshot = await getDocs(q);
      const clientsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setClients(clientsData);
    } catch (error) {
      console.error("Error fetching clients:", error);
    }
  };

  const handleAddClient = async () => {
    try {
      setMessage("");

      if (!name.trim()) {
        setMessage("Client name is required.");
        return;
      }

      const user = auth.currentUser;
      if (!user) {
        setMessage("User not logged in.");
        return;
      }

      setLoading(true);

      await addDoc(collection(db, "clients"), {
        name,
        age: age ? Number(age) : null,
        goal,
        notes,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });

      setName("");
      setAge("");
      setGoal("");
      setNotes("");
      setMessage("Client added successfully.");

      fetchClients();
    } catch (error) {
      console.error("Error adding client:", error);
      setMessage("Failed to add client.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <h1>Clients</h1>

      <div style={styles.card}>
        <h2>Add New Client</h2>

        <input
          type="text"
          placeholder="Client Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={styles.input}
        />

        <input
          type="number"
          placeholder="Age"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          style={styles.input}
        />

        <input
          type="text"
          placeholder="Goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          style={styles.input}
        />

        <textarea
          placeholder="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          style={styles.textarea}
        />

        {message && <p style={styles.message}>{message}</p>}

        <button
          style={styles.button}
          onClick={handleAddClient}
          disabled={loading}
        >
          {loading ? "Saving..." : "Add Client"}
        </button>
      </div>

      <div style={styles.card}>
        <h2>All Clients</h2>

 {clients.length === 0 ? (
  <p>No clients added yet.</p>
) : (
  clients.map((client) => (
    <Link
      key={client.id}
      to={`/clients/${client.id}`}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div style={styles.clientItem}>
        <p><strong>Name:</strong> {client.name}</p>
        <p><strong>Age:</strong> {client.age ?? "--"}</p>
        <p><strong>Goal:</strong> {client.goal || "--"}</p>
        <p><strong>Notes:</strong> {client.notes || "--"}</p>
      </div>
    </Link>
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
  addClientCard: {
    background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
    padding: "28px",
    borderRadius: "24px",
    marginBottom: "24px",
    border: "1px solid #dbeafe",
    boxShadow: "0 12px 28px rgba(37, 99, 235, 0.10)",
  },
  addHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "22px",
    gap: "16px",
  },
  addTitle: {
    margin: 0,
    fontSize: "24px",
    color: "#0f172a",
  },
  addSubtitle: {
    margin: "6px 0 0 0",
    color: "#64748b",
    fontSize: "14px",
  },
  addIconBox: {
    width: "48px",
    height: "48px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: "600",
    flexShrink: 0,
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "16px",
  },
  fullWidth: {
    gridColumn: "1 / -1",
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontSize: "14px",
    fontWeight: "600",
    color: "#334155",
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
    minHeight: "120px",
    fontSize: "15px",
    outline: "none",
    resize: "vertical",
  },
  buttonRow: {
    marginTop: "20px",
    display: "flex",
    justifyContent: "flex-start",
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
  message: {
    marginTop: "14px",
    marginBottom: "0",
    color: "#16a34a",
    fontWeight: "600",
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
  emptyText: {
    color: "#64748b",
  },
  clientCard: {
  background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
  border: "1px solid #e2e8f0",
  borderRadius: "22px",
  padding: "22px",
  boxShadow: "0 8px 20px rgba(15, 23, 42, 0.06)",
  minHeight: "210px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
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
  padding: "16px",
  color: "#334155",
  fontSize: "14px",
  lineHeight: 1.9,
  marginTop: "12px",
},
  openText: {
    marginTop: "14px",
    color: "#2563eb",
    fontWeight: "600",
    fontSize: "14px",
  },
};

export default ClientsPage;