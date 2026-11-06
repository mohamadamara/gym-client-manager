import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/auth";
import {
  addMeasurement,
  addSession,
  fetchClientWithData,
  setSessionStatus,
} from "../services/clients";
import { formatDate, toDateKey, tsToDate } from "../utils/date";
import {
  attendanceStats,
  bmiCategory,
  initial,
  metricChange,
  sortMeasurements,
  sortSessions,
} from "../utils/stats";
import Notice from "../components/Notice";
import ProgressChart from "../components/ProgressChart";
import SessionRow from "../components/SessionRow";
import Spinner from "../components/Spinner";
import StatCard, { Delta } from "../components/StatCard";
import {
  ActivityIcon,
  ArrowIcon,
  CalendarIcon,
  DumbbellIcon,
  FlameIcon,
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
    if (!measure.height || !measure.weight) {
      setMeasureMsg({ type: "error", text: "الرجاء إدخال الطول والوزن." });
      return;
    }
    try {
      const data = Object.fromEntries(
        MEASURE_FIELDS.map(({ key }) => [key, measure[key] ? Number(measure[key]) : null])
      );
      await addMeasurement(clientId, { ...data, bmi: Number(liveBmi) });
      setMeasure(EMPTY_MEASURE);
      setMeasureMsg({ type: "success", text: "تم حفظ القياسات بنجاح." });
      await loadClient(clientId, user.uid);
    } catch (error) {
      console.error("Error saving measurement:", error);
      setMeasureMsg({ type: "error", text: "فشل في حفظ القياسات." });
    }
  };

  const handleSaveSession = async (e) => {
    e.preventDefault();
    setSessionMsg(null);
    if (!session.date || !session.trainingFocus.trim()) {
      setSessionMsg({ type: "error", text: "الرجاء تحديد التاريخ ونوع التدريب." });
      return;
    }
    try {
      await addSession(clientId, session);
      setSession(EMPTY_SESSION);
      setSessionMsg({ type: "success", text: "تمت إضافة الجلسة بنجاح." });
      await loadClient(clientId, user.uid);
    } catch (error) {
      console.error("Error saving session:", error);
      setSessionMsg({ type: "error", text: "فشل في حفظ الجلسة." });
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
            {category && (
              <span className={`badge badge--${category.tone}`}>{category.label}</span>
            )}
          </div>
          {client.notes && <p className="hero-notes">{client.notes}</p>}
        </div>
      </section>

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
        <form className="card" onSubmit={handleSaveMeasurement}>
          <div className="card-header">
            <h2 className="card-title">
              <ActivityIcon /> قياس جديد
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
              حفظ القياسات
            </button>
            <Notice message={measureMsg} />
          </div>
        </form>

        <form className="card" onSubmit={handleSaveSession}>
          <div className="card-header">
            <h2 className="card-title">
              <DumbbellIcon /> جلسة تدريب جديدة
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
              إضافة الجلسة
            </button>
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
