import { useEffect, useState } from "react";
import { useAuth } from "../context/auth";
import { fetchClientsWithData, setSessionStatus } from "../services/clients";
import { addDays, formatDateKey, toDateKey } from "../utils/date";
import { attendanceStats, sortSessions, withSessionStatus } from "../utils/stats";
import Notice from "../components/Notice";
import SessionRow from "../components/SessionRow";
import Spinner from "../components/Spinner";
import StatCard from "../components/StatCard";
import { ActivityIcon, CheckIcon, XIcon } from "../components/Icons";

function groupByDate(sessions) {
  const groups = [];
  for (const s of sessions) {
    const last = groups[groups.length - 1];
    if (last && last.date === s.date) last.items.push(s);
    else groups.push({ date: s.date, items: [s] });
  }
  return groups;
}

function AppointmentsPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("upcoming");
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setClients(await fetchClientsWithData(user.uid));
      } catch (err) {
        console.error("Error fetching sessions:", err);
        setError({ type: "error", text: "تعذّر تحميل الجلسات." });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const handleStatus = async (session, status) => {
    try {
      await setSessionStatus(session.clientId, session.id, status);
      setClients((prev) =>
        withSessionStatus(prev, session.clientId, session.id, status)
      );
    } catch (err) {
      console.error("Error updating attendance:", err);
      setError({ type: "error", text: "تعذّر تحديث الحضور." });
    }
  };

  if (loading) return <Spinner />;

  const todayKey = toDateKey();
  const tomorrowKey = toDateKey(addDays(new Date(), 1));
  const monthAgoKey = toDateKey(addDays(new Date(), -30));

  const sessions = clients.flatMap((client) =>
    client.schedules
      .filter((s) => s.date)
      .map((s) => ({ ...s, clientId: client.id, clientName: client.name }))
  );

  // The first meeting set when adding a client shows here too.
  const meetings = clients
    .filter((c) => c.nextMeetingDate && c.nextMeetingDate >= todayKey)
    .map((c) => ({
      id: `meeting-${c.id}`,
      isMeeting: true,
      clientId: c.id,
      clientName: c.name,
      date: c.nextMeetingDate,
      trainingTime: c.nextMeetingTime,
      trainingFocus: "موعد متابعة",
    }));

  const upcoming = sortSessions([
    ...sessions.filter((s) => s.date >= todayKey),
    ...meetings,
  ]);
  const past = sortSessions(
    sessions.filter((s) => s.date < todayKey),
    "desc"
  );
  const monthSessions = sessions.filter(
    (s) => s.date >= monthAgoKey && s.date < todayKey
  );
  const monthStats = attendanceStats(monthSessions);
  const unmarkedCount = monthSessions.filter((s) => !s.status).length;

  const groups = groupByDate(tab === "upcoming" ? upcoming : past);

  const groupLabel = (date) => {
    if (date === todayKey) return "اليوم";
    if (date === tomorrowKey) return "غداً";
    return formatDateKey(date);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">الجدول</p>
          <h1 className="page-title">جلسات التدريب</h1>
          <p className="page-subtitle">
            جميع جلسات المتدربين مع تسجيل الحضور والغياب.
          </p>
        </div>
        <div className="tabs">
          <button
            className={`tab${tab === "upcoming" ? " active" : ""}`}
            onClick={() => setTab("upcoming")}
          >
            القادمة ({upcoming.length})
          </button>
          <button
            className={`tab${tab === "past" ? " active" : ""}`}
            onClick={() => setTab("past")}
          >
            السابقة ({past.length})
          </button>
        </div>
      </header>

      <Notice message={error} />

      <section className="stats-grid">
        <StatCard
          tone="green"
          icon={<CheckIcon />}
          label="حضور (آخر 30 يوم)"
          value={monthStats.done}
          hint={monthStats.rate != null ? `نسبة الحضور ${monthStats.rate}%` : "لا توجد بيانات"}
        />
        <StatCard
          tone="orange"
          icon={<XIcon />}
          label="غياب (آخر 30 يوم)"
          value={monthStats.missed}
        />
        <StatCard
          tone="blue"
          icon={<ActivityIcon />}
          label="بانتظار التسجيل"
          value={unmarkedCount}
          hint="سجّلها من تبويب السابقة"
        />
      </section>

      <section className="card">
        {groups.length === 0 ? (
          <p className="empty">
            {tab === "upcoming" ? "لا توجد جلسات قادمة." : "لا توجد جلسات سابقة."}
          </p>
        ) : (
          groups.map((group) => (
            <div key={group.date} className="date-group">
              <h3
                className={`date-group-title${group.date === todayKey ? " is-today" : ""}`}
              >
                {groupLabel(group.date)}
              </h3>
              {group.items.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  todayKey={todayKey}
                  onStatus={handleStatus}
                />
              ))}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default AppointmentsPage;
