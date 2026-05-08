import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../services/firebase";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
  doc,       // تم إضافة هذا
  deleteDoc  // تم إضافة هذا
} from "firebase/firestore";

function ClientsPage() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [goal, setGoal] = useState("");
  const [notes, setNotes] = useState("");
  const [nextMeetingDate, setNextMeetingDate] = useState("");
  const [nextMeetingTime, setNextMeetingTime] = useState("");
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
        setMessage("اسم العميل مطلوب.");
        return;
      }
      const user = auth.currentUser;
      if (!user) {
        setMessage("المستخدم غير مسجل الدخول.");
        return;
      }
      setLoading(true);
      await addDoc(collection(db, "clients"), {
        name,
        age: age ? Number(age) : null,
        goal,
        notes,
        nextMeetingDate,
        nextMeetingTime,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      setName("");
      setAge("");
      setGoal("");
      setNotes("");
      setNextMeetingDate("");
      setNextMeetingTime("");
      setMessage("تم إضافة العميل بنجاح.");
      fetchClients();
    } catch (error) {
      console.error("Error adding client:", error);
      setMessage("فشل في إضافة العميل.");
    } finally {
      setLoading(false);
    }
  };

  // --- دالة الحذف الجديدة ---
  const handleDeleteClient = async (clientId, e) => {
    // نمنع الانتقال لصفحة العميل عند الضغط على زر الحذف
    e.preventDefault();

    // رسالة تأكيد قبل الحذف
    const confirmDelete = window.confirm("هل أنت متأكد من حذف هذا العميل؟ لا يمكن التراجع عن هذا الإجراء.");
    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, "clients", clientId));
      // تحديث القائمة عن طريق إزالة العميل المحذوف من الـ state مباشرة
      setClients(clients.filter(client => client.id !== clientId));
      // ملاحظة: يمكنك أيضاً استدعاء fetchClients() بدلاً من السطر السابق لتحديث القائمة من قاعدة البيانات مباشرة
    } catch (error) {
      console.error("Error deleting client:", error);
      alert("حدث خطأ أثناء حذف العميل.");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <div style={styles.heroCard}>
          <h1 style={styles.heroTitle}>لوحة العملاء</h1>
          <p style={styles.heroSubtitle}>
            إدارة جميع العملاء وفتح ملف كل عميل بسهولة.
          </p>
          <Link to="/appointments" style={styles.appointmentsButton}>
            عرض جميع المواعيد ←
          </Link>
        </div>

        <div style={styles.addClientCard}>
          <div style={styles.addHeader}>
            <div>
              <h2 style={styles.addTitle}>إضافة عميل جديد</h2>
              <p style={styles.addSubtitle}>
                إنشاء ملف عميل جديد وتحديد الموعد الأول.
              </p>
            </div>
            <div style={styles.addIconBox}>＋</div>
          </div>

          <div style={styles.formGrid}>
            <div>
              <label style={styles.label}>اسم العميل</label>
              <input
                type="text"
                placeholder="أدخل الاسم الكامل"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={styles.input}
              />
            </div>
            <div>
              <label style={styles.label}>العمر</label>
              <input
                type="number"
                placeholder="أدخل العمر"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                style={styles.input}
              />
            </div>
            <div style={styles.fullWidth}>
              <label style={styles.label}>الهدف</label>
              <input
                type="text"
                placeholder="مثال: إنقاص الوزن، بناء العضلات"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                style={styles.input}
              />
            </div>
            <div>
              <label style={styles.label}>تاريخ الموعد</label>
              <input
                type="date"
                value={nextMeetingDate}
                onChange={(e) => setNextMeetingDate(e.target.value)}
                style={styles.input}
              />
            </div>
            <div>
              <label style={styles.label}>وقت الموعد</label>
              <input
                type="time"
                value={nextMeetingTime}
                onChange={(e) => setNextMeetingTime(e.target.value)}
                style={styles.input}
              />
            </div>
            <div style={styles.fullWidth}>
              <label style={styles.label}>ملاحظات</label>
              <textarea
                placeholder="أضف ملاحظات حول العميل..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={styles.textarea}
              />
            </div>
          </div>

          {message && <p style={styles.message}>{message}</p>}

          <div style={styles.buttonRow}>
            <button
              style={styles.button}
              onClick={handleAddClient}
              disabled={loading}
            >
              {loading ? "جاري الحفظ..." : "إضافة عميل"}
            </button>
          </div>
        </div>

        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>جميع العملاء</h2>
          {clients.length === 0 ? (
            <p style={styles.emptyText}>لا يوجد عملاء بعد.</p>
          ) : (
            <div style={styles.clientGrid}>
              {[...clients]
                .sort((a, b) => {
                  if (!a.nextMeetingDate) return 1;
                  if (!b.nextMeetingDate) return -1;
                  const dateA = new Date(a.nextMeetingDate + "T" + (a.nextMeetingTime || "00:00"));
                  const dateB = new Date(b.nextMeetingDate + "T" + (b.nextMeetingTime || "00:00"));
                  return dateA.getTime() - dateB.getTime();
                })
                .map((client) => (
                  <Link
                    key={client.id}
                    to={`/clients/${client.id}`}
                    style={styles.link}
                  >
                    <div style={styles.clientCard}>
                      <div style={styles.clientTop}>
                        <div style={styles.avatar}>
                          {client.name
                            ? client.name.charAt(0).toUpperCase()
                            : "ع"}
                        </div>
                        <div style={styles.clientHeaderText}>
                          <h3 style={styles.clientName}>{client.name}</h3>
                          <p style={styles.clientAge}>
                            العمر: {client.age ?? "--"}
                          </p>
                        </div>
                      </div>
                      <div style={styles.clientInfoBox}>
                        <p style={styles.clientText}>
                          <strong>الهدف:</strong> {client.goal || "--"}
                        </p>
                        <p style={styles.clientText}>
                          <strong>الموعد:</strong>{" "}
                          {client.nextMeetingDate || "--"}{" "}
                          {client.nextMeetingTime || ""}
                        </p>
                        <p style={{ ...styles.clientText, marginBottom: 0 }}>
                          <strong>ملاحظات:</strong> {client.notes || "--"}
                        </p>
                      </div>
                      <div style={styles.clientFooter}>
                        <span style={styles.openBadge}>فتح الملف</span>
                        {/* --- زر الحذف الجديد --- */}
                        <button
                          style={styles.deleteButton}
                          onClick={(e) => handleDeleteClient(client.id, e)}
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </Link>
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
    marginBottom: "10px",
  },
  appointmentsButton: {
    display: "inline-block",
    marginTop: "16px",
    padding: "10px 18px",
    background: "white",
    color: "#2563eb",
    borderRadius: "12px",
    textDecoration: "none",
    fontWeight: "700",
    fontSize: "14px",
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
    marginBottom: "20px",
    color: "#0f172a",
    fontSize: "22px",
  },
  emptyText: {
    color: "#64748b",
  },
  link: {
    textDecoration: "none",
    color: "inherit",
  },
  clientGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "24px",
    marginTop: "18px",
  },
  clientCard: {
    background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
    border: "1px solid #e2e8f0",
    borderRadius: "22px",
    padding: "22px",
    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.06)",
    minHeight: "250px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  clientTop: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "14px",
  },
  avatar: {
    width: "54px",
    height: "54px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "700",
    fontSize: "20px",
    flexShrink: 0,
  },
  clientHeaderText: {
    flex: 1,
  },
  clientName: {
    margin: 0,
    color: "#0f172a",
    fontSize: "20px",
    lineHeight: 1.4,
  },
  clientAge: {
    margin: "6px 0 0 0",
    color: "#64748b",
    fontSize: "14px",
    lineHeight: 1.5,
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
  clientText: {
    margin: "0 0 10px 0",
  },
  clientFooter: {
    marginTop: "18px",
    display: "flex",
    justifyContent: "space-between", // تعديل: جعل المسافة بين الزرين (زر الفتح والحذف)
    alignItems: "center"
  },
  openBadge: {
    display: "inline-block",
    padding: "10px 14px",
    borderRadius: "999px",
    background: "#eff6ff",
    color: "#2563eb",
    fontSize: "13px",
    fontWeight: "700",
  },
  // --- ستايل زر الحذف الجديد ---
  deleteButton: {
    background: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "999px",
    padding: "8px 16px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
    transition: "background 0.2s ease",
  }
};

export default ClientsPage;