import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/auth";
import {
  addMeasurement,
  addSession,
  deleteRecord,
  fetchClientWithData,
  setSessionStatus,
  updateRecord,
} from "../services/clients";
import { formatDate, formatDateKey, toDateKey, tsToDate } from "../utils/date";
import { checkMeasurement, checkSession } from "../utils/validation";
import {
  attendanceStats,
  bmiCategory,
  initial,
  metricChange,
  sortMeasurements,
  sortSessions,
} from "../utils/stats";
import ClientInfoForm from "../components/ClientInfoForm";
import Notice from "../components/Notice";
import ProgressChart from "../components/ProgressChart";
import RowActions from "../components/RowActions";
import SubscriptionCard from "../components/SubscriptionCard";
import SessionRow from "../components/SessionRow";
import Spinner from "../components/Spinner";
import StatCard, { Delta } from "../components/StatCard";
import {
  ActivityIcon,
  ArrowIcon,
  CalendarIcon,
  DumbbellIcon,
  EditIcon,
  FlameIcon,
  PhoneIcon,
  TrendIcon,
} from "../components/Icons";

const METRICS = [
  { key: "weight", label: "الوزن", unit: "كغ" },
  { key: "bmi", label: "BMI", unit: "" },
  { key: "waist", label: "الخصر", unit: "سم" },
  { key: "hip", label: "الورك", unit: "سم" },
  { key: "chest", label: "الصدر", unit: "سم" },
  { key: "hands", label: "الذراعين", unit: "سم" },
  { key: "stomach", label: "البطن", unit: "سم" },
];

const MEASURE_FIELDS = [
  { key: "height", label: "الطول (سم)" },
  { key: "weight", label: "الوزن (كغ)" },
  { key: "hip", label: "الورك (سم)" },
  { key: "waist", label: "الخصر (سم)" },
  { key: "chest", label: "الصدر (سم)" },
  { key: "hands", label: "الذراعين (سم)" },
  { key: "stomach", label: "البطن (سم)" },
];

const EMPTY_MEASURE = Object.fromEntries(MEASURE_FIELDS.map((f) => [f.key, ""]));
const EMPTY_SESSION = { date: "", trainingFocus: "", trainingTime: "", notes: "" };
const FOCUS_OPTIONS = ["صدر", "ظهر", "أرجل", "أكتاف", "ذراعين", "بطن", "كارديو", "جسم كامل"];

function ClientDetailsPage() {
  const { clientId } = useParams();
  const { user } = useAuth();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [measure, setMeasure] = useState(EMPTY_MEASURE);
  const [session, setSession] = useState(EMPTY_SESSION);
  const [measureMsg, setMeasureMsg] = useState(null);
  const [sessionMsg, setSessionMsg] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editingMeasureId, setEditingMeasureId] = useState(null);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const measureFormRef = useRef(null);
  const sessionFormRef = useRef(null);
  const [metric, setMetric] = useState("weight");
  const [sessionTab, setSessionTab] = useState("upcoming");

  const loadClient = async (id, uid) => {
    try {
      setClient(await fetchClientWithData(id, uid));
    } catch (error) {
      console.error("Error fetching client:", error);
      setClient(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClient(clientId, user.uid);
  }, [clientId, user]);

  const height = parseFloat(measure.height);
  const weight = parseFloat(measure.weight);
  const liveBmi = height && weight ? (weight / (height / 100) ** 2).toFixed(1) : "";

  const handleSaveMeasurement = async (e) => {
    e.preventDefault();
    setMeasureMsg(null);
    const problem = checkMeasurement(measure);
    if (problem) {
      setMeasureMsg({ type: "error", text: problem });
      return;
    }
    try {
      const data = Object.fromEntries(
        MEASURE_FIELDS.map(({ key }) => [key, measure[key] ? Number(measure[key]) : null])
      );
      if (editingMeasureId) {
        await updateRecord(clientId, "measurements", editingMeasureId, {
          ...data,
          bmi: Number(liveBmi),
        });
      } else {
        await addMeasurement(clientId, { ...data, bmi: Number(liveBmi) });
      }
      setMeasure(EMPTY_MEASURE);
      setMeasureMsg({
        type: "success",
        text: editingMeasureId ? "تم تعديل القياس." : "تم حفظ القياسات بنجاح.",
      });
      setEditingMeasureId(null);
      await loadClient(clientId, user.uid);
    } catch (error) {
      console.error("Error saving measurement:", error);
      setMeasureMsg({ type: "error", text: "فشل في حفظ القياسات." });
    }
  };

  const startEditMeasurement = (m) => {
    setEditingMeasureId(m.id);
    setMeasure(Object.fromEntries(MEASURE_FIELDS.map(({ key }) => [key, m[key] ?? ""])));
    setMeasureMsg(null);
    measureFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const cancelEditMeasurement = () => {
    setEditingMeasureId(null);
    setMeasure(EMPTY_MEASURE);
    setMeasureMsg(null);
  };

  const handleDeleteMeasurement = async (m) => {
    const when = formatDate(tsToDate(m.createdAt));
    if (!window.confirm(`حذف قياس ${when} (الوزن ${m.weight ?? "--"} كغ)؟ لا يمكن التراجع.`)) return;
    try {
      await deleteRecord(clientId, "measurements", m.id);
      if (editingMeasureId === m.id) cancelEditMeasurement();
      setMeasureMsg({ type: "success", text: "تم حذف القياس." });
      await loadClient(clientId, user.uid);
    } catch (error) {
      console.error("Error deleting measurement:", error);
      setMeasureMsg({ type: "error", text: "فشل في حذف القياس." });
    }
  };

  const handleSaveSession = async (e) => {
    e.preventDefault();
    setSessionMsg(null);
    const problem = checkSession(session);
    if (problem) {
      setSessionMsg({ type: "error", text: problem });
      return;
    }
    try {
      if (editingSessionId) {
        await updateRecord(clientId, "schedules", editingSessionId, session);
      } else {
        await addSession(clientId, session);
      }
      setSession(EMPTY_SESSION);
      setSessionMsg({
        type: "success",
        text: editingSessionId ? "تم تعديل الجلسة." : "تمت إضافة الجلسة بنجاح.",
      });
      setEditingSessionId(null);
      await loadClient(clientId, user.uid);
    } catch (error) {
      console.error("Error saving session:", error);
      setSessionMsg({ type: "error", text: "فشل في حفظ الجلسة." });
    }
  };

  const startEditSession = (s) => {
    setEditingSessionId(s.id);
    setSession({
      date: s.date || "",
      trainingFocus: s.trainingFocus || "",
      trainingTime: s.trainingTime || "",
      notes: s.notes || "",
    });
    setSessionMsg(null);
    sessionFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const cancelEditSession = () => {
    setEditingSessionId(null);
    setSession(EMPTY_SESSION);
    setSessionMsg(null);
  };

  const handleDeleteSession = async (s) => {
    const label = `${s.trainingFocus || "تدريب"} — ${formatDateKey(s.date)}`;
    if (!window.confirm(`حذف جلسة "${label}"؟ لا يمكن التراجع.`)) return;
    try {
      await deleteRecord(clientId, "schedules", s.id);
      if (editingSessionId === s.id) cancelEditSession();
      setSessionMsg({ type: "success", text: "تم حذف الجلسة." });
      await loadClient(clientId, user.uid);
    } catch (error) {
      console.error("Error deleting session:", error);
      setSessionMsg({ type: "error", text: "فشل في حذف الجلسة." });
    }
  };

  const handleStatus = async (item, status) => {
    try {
      await setSessionStatus(clientId, item.id, status);
      setClient((prev) => ({
        ...prev,
        schedules: prev.schedules.map((s) => (s.id === item.id ? { ...s, status } : s)),
      }));
    } catch (error) {
      console.error("Error updating attendance:", error);
      setSessionMsg({ type: "error", text: "تعذّر تحديث الحضور." });
    }
  };

  if (loading) return <Spinner />;

  if (!client) {
    return (
      <div className="page">
        <Link to="/clients" className="back-link">
          <ArrowIcon size={18} /> العودة إلى المتدربين
        </Link>
        <p className="empty">لم يتم العثور على هذا المتدرب.</p>
      </div>
    );
  }

  const todayKey = toDateKey();
  const measurements = sortMeasurements(client.measurements);
  const latest = measurements[measurements.length - 1];
  const weightChange = metricChange(measurements, "weight");
  const attendance = attendanceStats(client.schedules);
  const category = bmiCategory(latest?.bmi);

  const activeMetric = METRICS.find((m) => m.key === metric);
  const metricPoints = measurements
    .filter((m) => m[metric] != null)
    .map((m) => ({ date: tsToDate(m.createdAt), value: m[metric] }));
  const metricStats = metricChange(measurements, metric);

  const upcomingSessions = sortSessions(
    client.schedules.filter((s) => !s.date || s.date >= todayKey)
  );
  const pastSessions = sortSessions(
    client.schedules.filter((s) => s.date && s.date < todayKey),
    "desc"
  );
  const shownSessions = sessionTab === "upcoming" ? upcomingSessions : pastSessions;

  return (
    <div className="page">
      <Link to="/clients" className="back-link">
        <ArrowIcon size={18} /> العودة إلى المتدربين
      </Link>

      <section className="hero">
        <span className="avatar avatar--lg">{initial(client.name)}</span>
        <div className="session-main">
          <h1 className="hero-name">{client.name}</h1>
          <div className="hero-meta">
            <span className="badge">العمر: {client.age ?? "--"}</span>
            <span className="badge">الهدف: {client.goal || "--"}</span>
            {client.phone && (
              <span className="badge">
                <PhoneIcon size={12} />&nbsp;<span className="ltr">{client.phone}</span>
              </span>
            )}
            {category && (
              <span className={`badge badge--${category.tone}`}>{category.label}</span>
            )}
          </div>
          {client.notes && <p className="hero-notes">{client.notes}</p>}
        </div>
        {!editing && (
          <button className="btn btn-ghost" onClick={() => setEditing(true)}>
            <EditIcon size={18} /> تعديل البيانات
          </button>
        )}
      </section>

      {editing && (
        <ClientInfoForm
          client={client}
          onCancel={() => setEditing(false)}
          onSaved={async () => {
            await loadClient(clientId, user.uid);
            setEditing(false);
          }}
        />
      )}

      <section className="stats-grid">
        <StatCard
          tone="accent"
          icon={<ActivityIcon />}
          label="الوزن الحالي"
          value={latest?.weight ?? "--"}
          unit={latest?.weight ? "كغ" : ""}
          hint={latest ? `آخر قياس: ${formatDate(tsToDate(latest.createdAt))}` : "لا توجد قياسات"}
        />
        <StatCard
          tone="blue"
          icon={<TrendIcon />}
          label="التغيير منذ البداية"
          value={<Delta value={weightChange?.diff ?? null} unit="كغ" />}
          hint={weightChange ? `بدأ بوزن ${weightChange.first} كغ` : "--"}
        />
        <StatCard
          tone="green"
          icon={<CalendarIcon />}
          label="نسبة الحضور"
          value={attendance.rate ?? "--"}
          unit={attendance.rate != null ? "%" : ""}
          hint={`${attendance.done} حضور · ${attendance.missed} غياب`}
        />
        <StatCard
          tone="orange"
          icon={<FlameIcon />}
          label="سلسلة الحضور"
          value={attendance.streak}
          unit="جلسة"
          hint="جلسات متتالية بدون غياب"
        />
      </section>

      <SubscriptionCard
        client={client}
        todayKey={todayKey}
        onSaved={() => loadClient(clientId, user.uid)}
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <TrendIcon /> منحنى التقدم
            </h2>
            <p className="card-subtitle">تابع تغيّر القياسات مع الوقت.</p>
          </div>
          <div className="tabs">
            {METRICS.map((m) => (
              <button
                key={m.key}
                className={`tab${metric === m.key ? " active" : ""}`}
                onClick={() => setMetric(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {metricStats && (
          <div className="chart-summary">
            <div className="metric">
              <div className="metric-value">
                {metricStats.first} {activeMetric.unit}
              </div>
              <div className="metric-label">البداية</div>
            </div>
            <div className="metric">
              <div className="metric-value">
                {metricStats.last} {activeMetric.unit}
              </div>
              <div className="metric-label">الحالي</div>
            </div>
            <div className="metric">
              <div className="metric-value">
                <Delta value={metricStats.diff} unit={activeMetric.unit} />
              </div>
              <div className="metric-label">التغيير</div>
            </div>
          </div>
        )}

        <ProgressChart points={metricPoints} unit={activeMetric.unit} />
      </section>

      <div className="grid-2">
        <form
          ref={measureFormRef}
          className={`card${editingMeasureId ? " is-editing" : ""}`}
          onSubmit={handleSaveMeasurement}
        >
          <div className="card-header">
            <h2 className="card-title">
              {editingMeasureId ? <EditIcon /> : <ActivityIcon />}
              {editingMeasureId ? "تعديل قياس" : "قياس جديد"}
            </h2>
          </div>
          <div className="form-grid">
            {MEASURE_FIELDS.map(({ key, label }) => (
              <div className="field" key={key}>
                <label>{label}</label>
                <input
                  className="input"
                  type="number"
                  step="0.1"
                  value={measure[key]}
                  onChange={(e) => setMeasure((prev) => ({ ...prev, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="field">
              <label>مؤشر كتلة الجسم</label>
              <div className="input">{liveBmi || "--"}</div>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">
              {editingMeasureId ? "حفظ التعديلات" : "حفظ القياسات"}
            </button>
            {editingMeasureId && (
              <button className="btn btn-ghost" type="button" onClick={cancelEditMeasurement}>
                إلغاء
              </button>
            )}
            <Notice message={measureMsg} />
          </div>
        </form>

        <form
          ref={sessionFormRef}
          className={`card${editingSessionId ? " is-editing" : ""}`}
          onSubmit={handleSaveSession}
        >
          <div className="card-header">
            <h2 className="card-title">
              {editingSessionId ? <EditIcon /> : <DumbbellIcon />}
              {editingSessionId ? "تعديل جلسة" : "جلسة تدريب جديدة"}
            </h2>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>التاريخ</label>
              <input
                className="input"
                type="date"
                value={session.date}
                onChange={(e) => setSession((prev) => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>الوقت</label>
              <input
                className="input"
                type="time"
                value={session.trainingTime}
                onChange={(e) =>
                  setSession((prev) => ({ ...prev, trainingTime: e.target.value }))
                }
              />
            </div>
            <div className="field full">
              <label>نوع التدريب</label>
              <input
                className="input"
                list="focus-options"
                placeholder="مثال: أرجل"
                value={session.trainingFocus}
                onChange={(e) =>
                  setSession((prev) => ({ ...prev, trainingFocus: e.target.value }))
                }
              />
              <datalist id="focus-options">
                {FOCUS_OPTIONS.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </div>
            <div className="field full">
              <label>ملاحظات</label>
              <textarea
                className="input"
                placeholder="التمارين، الأوزان، عدد التكرارات..."
                value={session.notes}
                onChange={(e) => setSession((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">
              {editingSessionId ? "حفظ التعديلات" : "إضافة الجلسة"}
            </button>
            {editingSessionId && (
              <button className="btn btn-ghost" type="button" onClick={cancelEditSession}>
                إلغاء
              </button>
            )}
            <Notice message={sessionMsg} />
          </div>
        </form>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <CalendarIcon /> جلسات التدريب
          </h2>
          <div className="tabs">
            <button
              className={`tab${sessionTab === "upcoming" ? " active" : ""}`}
              onClick={() => setSessionTab("upcoming")}
            >
              القادمة ({upcomingSessions.length})
            </button>
            <button
              className={`tab${sessionTab === "past" ? " active" : ""}`}
              onClick={() => setSessionTab("past")}
            >
              السابقة ({pastSessions.length})
            </button>
          </div>
        </div>
        {shownSessions.length === 0 ? (
          <p className="empty">
            {sessionTab === "upcoming" ? "لا توجد جلسات قادمة." : "لا توجد جلسات سابقة."}
          </p>
        ) : (
          <div className="session-list">
            {shownSessions.map((s) => (
              <SessionRow
                key={s.id}
                session={s}
                todayKey={todayKey}
                onStatus={handleStatus}
                onEdit={startEditSession}
                onDelete={handleDeleteSession}
                showClient={false}
              />
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <ActivityIcon /> سجل القياسات
          </h2>
          <span className="count-pill">{measurements.length}</span>
        </div>
        {measurements.length === 0 ? (
          <p className="empty">لا توجد قياسات بعد.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الوزن</th>
                  <th>BMI</th>
                  <th>الطول</th>
                  <th>الخصر</th>
                  <th>الورك</th>
                  <th>الصدر</th>
                  <th>الذراعين</th>
                  <th>البطن</th>
                  <th>تعديل</th>
                </tr>
              </thead>
              <tbody>
                {[...measurements].reverse().map((m) => (
                  <tr key={m.id}>
                    <td>{formatDate(tsToDate(m.createdAt))}</td>
                    <td className="strong">{m.weight ?? "--"}</td>
                    <td>{m.bmi ?? "--"}</td>
                    <td>{m.height ?? "--"}</td>
                    <td>{m.waist ?? "--"}</td>
                    <td>{m.hip ?? "--"}</td>
                    <td>{m.chest ?? "--"}</td>
                    <td>{m.hands ?? "--"}</td>
                    <td>{m.stomach ?? "--"}</td>
                    <td>
                      <RowActions
                        label="القياس"
                        onEdit={() => startEditMeasurement(m)}
                        onDelete={() => handleDeleteMeasurement(m)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default ClientDetailsPage;
