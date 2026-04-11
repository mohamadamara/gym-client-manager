import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../services/firebase";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

function AppointmentsPage() {
  const [allAppointments, setAllAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const todayString = new Date().toISOString().split("T")[0];
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  useEffect(() => {
    fetchAllAppointments();
  }, []);

  const fetchAllAppointments = async () => {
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

      const combined = [];

      for (const client of clientsData) {
        const schedulesSnapshot = await getDocs(
          collection(db, "clients", client.id, "schedules")
        );

        schedulesSnapshot.docs.forEach((schedDoc) => {
          const sched = schedDoc.data();
          if (sched.date) {
            const schedDate = new Date(sched.date + "T00:00:00");
            if (schedDate >= todayDate) {
              combined.push({
                clientId: client.id,
                clientName: client.name,
                clientGoal: client.goal || "--",
                date: sched.date,
                time: sched.trainingTime || "",
                type: sched.trainingFocus || "Training",
                notes: sched.notes || "",
              });
            }
          }
        });
      }

      const sorted = combined.sort((a, b) => {
        const dateA = new Date(a.date + "T" + (a.time || "00:00"));
        const dateB = new Date(b.date + "T" + (b.time || "00:00"));
        return dateA.getTime() - dateB.getTime();
      });

      setAllAppointments(sorted);
    } catch (error) {
      console.error("Error fetching appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <Link to="/clients" style={styles.backButton}>
          ← Back to Clients
        </Link>

        <div style={styles.heroCard}>
          <h1 style={styles.heroTitle}>All Training Days</h1>
          <p style={styles.heroSubtitle}>
            All upcoming training sessions from all clients sorted by date and time.
          </p>
        </div>

        {loading ? (
          <p style={styles.emptyText}>Loading...</p>
        ) : allAppointments.length === 0 ? (
          <div style={styles.card}>
            <p style={styles.emptyText}>
              No upcoming training days found.
            </p>
          </div>
        ) : (
          <div style={styles.appointmentList}>
            {allAppointments.map((item, index) => {
              const isToday = item.date === todayString;
              const isNext = index === 0;

              return (
                <Link
                  key={index}
                  to={`/clients/${item.clientId}`}
                  style={styles.link}
                >
                  <div
                    style={{
                      ...styles.appointmentCard,
                      ...(isToday ? styles.todayCard : {}),
                      ...(isNext && !isToday ? styles.nextCard : {}),
                    }}
                  >
                    <div style={styles.leftSection}>
                      <div style={styles.avatar}>
                        {item.clientName
                          ? item.clientName.charAt(0).toUpperCase()
                          : "C"}
                      </div>
                      <div>
                        <p style={styles.clientName}>{item.clientName}</p>
                        <p style={styles.typeText}>{item.type}</p>
                        {item.notes ? (
                          <p style={styles.notesText}>{item.notes}</p>
                        ) : null}
                      </div>
                    </div>

                    <div style={styles.rightSection}>
                      <p style={styles.dateText}>{item.date}</p>
                      {item.time ? (
                        <p style={styles.timeText}>{item.time}</p>
                      ) : null}
                      {isToday && (
                        <span style={styles.todayBadge}>Today</span>
                      )}
                      {isNext && !isToday && (
                        <span style={styles.nextBadge}>Next</span>
                      )}
                      {!isNext && !isToday && (
                        <span style={styles.trainingBadge}>Training</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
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
    maxWidth: "900px",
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
    lineHeight: 1.6,
  },
  card: {
    background: "white",
    padding: "24px",
    borderRadius: "22px",
    marginBottom: "24px",
    boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
  },
  emptyText: {
    color: "#64748b",
  },
  appointmentList: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  link: {
    textDecoration: "none",
    color: "inherit",
  },
  appointmentCard: {
    background: "white",
    borderRadius: "20px",
    padding: "20px 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    boxShadow: "0 6px 18px rgba(15, 23, 42, 0.07)",
    border: "1px solid #e2e8f0",
  },
  nextCard: {
    border: "2px solid #2563eb",
    background: "linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)",
  },
  todayCard: {
    border: "2px solid #16a34a",
    background: "linear-gradient(180deg, #f0fdf4 0%, #dcfce7 100%)",
  },
  leftSection: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  avatar: {
    width: "52px",
    height: "52px",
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
  clientName: {
    margin: 0,
    fontSize: "18px",
    fontWeight: "700",
    color: "#0f172a",
  },
  typeText: {
    margin: "4px 0 0 0",
    fontSize: "13px",
    color: "#2563eb",
    fontWeight: "600",
  },
  notesText: {
    margin: "4px 0 0 0",
    fontSize: "12px",
    color: "#64748b",
  },
  rightSection: {
    textAlign: "right",
  },
  dateText: {
    margin: 0,
    fontSize: "16px",
    fontWeight: "700",
    color: "#0f172a",
  },
  timeText: {
    margin: "4px 0 8px 0",
    fontSize: "14px",
    color: "#475569",
  },
  nextBadge: {
    display: "inline-block",
    padding: "4px 12px",
    borderRadius: "999px",
    background: "#2563eb",
    color: "white",
    fontSize: "12px",
    fontWeight: "700",
  },
  trainingBadge: {
    display: "inline-block",
    padding: "4px 12px",
    borderRadius: "999px",
    background: "#7c3aed",
    color: "white",
    fontSize: "12px",
    fontWeight: "700",
  },
  todayBadge: {
    display: "inline-block",
    padding: "4px 12px",
    borderRadius: "999px",
    background: "#16a34a",
    color: "white",
    fontSize: "12px",
    fontWeight: "700",
  },
};

export default AppointmentsPage;