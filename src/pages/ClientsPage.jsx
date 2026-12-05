import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import {
  addClient,
  deleteClientCompletely,
  fetchClientsWithData,
} from "../services/clients";
import { formatDateKey, toDateKey } from "../utils/date";
import {
  attendanceStats,
  initial,
  metricChange,
  nextSessionFor,
  sortMeasurements,
} from "../utils/stats";
import { CURRENCY, subscriptionStatus } from "../utils/payments";
import { checkClient } from "../utils/validation";
import Notice from "../components/Notice";
import Spinner from "../components/Spinner";
import SubscriptionBadge from "../components/SubscriptionBadge";
import { Delta } from "../components/StatCard";
import {
  CalendarIcon,
  PlusIcon,
  SearchIcon,
  TargetIcon,
  TrashIcon,
  XIcon,
} from "../components/Icons";

const EMPTY_FORM = {
  name: "",
  age: "",
  goal: "",
  phone: "",
  monthlyFee: "",
  notes: "",
  nextMeetingDate: "",
  nextMeetingTime: "",
};

function ClientsPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [search, setSearch] = useState("");

  const loadClients = async (uid) => {
    try {
      setClients(await fetchClientsWithData(uid));
    } catch (error) {
      console.error("Error fetching clients:", error);
      setMessage({ type: "error", text: "تعذّر تحميل المتدربين." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients(user.uid);
  }, [user]);

  const updateField = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleAddClient = async (e) => {
    e.preventDefault();
    setMessage(null);
    const problem = checkClient(form);
    if (problem) {
      setMessage({ type: "error", text: problem });
      return;
    }
    setSaving(true);
    try {
      await addClient(user.uid, {
        ...form,
        name: form.name.trim(),
        age: form.age ? Number(form.age) : null,
        phone: form.phone.trim(),
        monthlyFee: form.monthlyFee ? Number(form.monthlyFee) : null,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      setMessage({ type: "success", text: "تمت إضافة المتدرب بنجاح." });
      await loadClients(user.uid);
    } catch (error) {
      console.error("Error adding client:", error);
      setMessage({ type: "error", text: "فشل في إضافة المتدرب." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClient = async (client, e) => {
    e.preventDefault();
    e.stopPropagation();
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف "${client.name}"؟ سيتم حذف جميع قياساته وجلساته ولا يمكن التراجع.`
    );
    if (!confirmed) return;

    try {
      await deleteClientCompletely(client.id);
      setClients((prev) => prev.filter((c) => c.id !== client.id));
      setMessage({ type: "success", text: "تم حذف المتدرب." });
    } catch (error) {
      console.error("Error deleting client:", error);
      setMessage({ type: "error", text: "حدث خطأ أثناء حذف المتدرب." });
    }
  };

  const todayKey = toDateKey();
  const term = search.trim().toLowerCase();
  const visibleClients = clients
    .filter(
      (c) =>
        !term ||
        c.name?.toLowerCase().includes(term) ||
        c.goal?.toLowerCase().includes(term)
    )
    .map((client) => {
      const measurements = sortMeasurements(client.measurements);
      return {
        client,
        weight: metricChange(measurements, "weight"),
        attendance: attendanceStats(client.schedules),
        next: nextSessionFor(client, todayKey),
        subscription: subscriptionStatus(client.payments, todayKey),
      };
    })
    .sort((a, b) => {
      if (!a.next) return 1;
      if (!b.next) return -1;
      return a.next.date.localeCompare(b.next.date);
    });

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">فريقك</p>
          <h1 className="page-title">المتدربين</h1>
          <p className="page-subtitle">
            {clients.length} متدرب · افتح ملف أي متدرب لمتابعة تقدمه.
          </p>
        </div>
        <button
          className={`btn ${showForm ? "btn-ghost" : "btn-primary"}`}
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? <XIcon size={18} /> : <PlusIcon size={18} />}
          {showForm ? "إغلاق" : "إضافة متدرب"}
        </button>
      </header>

      <Notice message={message} />

      {showForm && (
        <form className="card" onSubmit={handleAddClient}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <PlusIcon /> متدرب جديد
              </h2>
              <p className="card-subtitle">أنشئ ملفاً جديداً وحدد الموعد الأول.</p>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>اسم المتدرب</label>
              <input
                className="input"
                placeholder="الاسم الكامل"
                value={form.name}
                onChange={updateField("name")}
              />
            </div>
            <div className="field">
              <label>العمر</label>
              <input
                className="input"
                type="number"
                placeholder="مثال: 28"
                value={form.age}
                onChange={updateField("age")}
              />
            </div>
            <div className="field full">
              <label>الهدف</label>
              <input
                className="input"
                placeholder="مثال: إنقاص الوزن، بناء العضلات"
                value={form.goal}
                onChange={updateField("goal")}
              />
            </div>
            <div className="field">
              <label>رقم الهاتف (واتساب)</label>
              <input
                className="input ltr"
                type="tel"
                placeholder="05X-XXX-XXXX"
                value={form.phone}
                onChange={updateField("phone")}
              />
            </div>
            <div className="field">
              <label>الاشتراك الشهري ({CURRENCY})</label>
              <input
                className="input"
                type="number"
                placeholder="مثال: 250"
                value={form.monthlyFee}
                onChange={updateField("monthlyFee")}
              />
            </div>
            <div className="field">
              <label>تاريخ الموعد الأول</label>
              <input
                className="input"
                type="date"
                value={form.nextMeetingDate}
                onChange={updateField("nextMeetingDate")}
              />
            </div>
            <div className="field">
              <label>وقت الموعد</label>
              <input
                className="input"
                type="time"
                value={form.nextMeetingTime}
                onChange={updateField("nextMeetingTime")}
              />
            </div>
            <div className="field full">
              <label>ملاحظات</label>
              <textarea
                className="input"
                placeholder="إصابات، حساسية، مستوى اللياقة..."
                value={form.notes}
                onChange={updateField("notes")}
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "جاري الحفظ..." : "حفظ المتدرب"}
            </button>
          </div>
        </form>
      )}

      <div className="search">
        <SearchIcon size={18} />
        <input
          className="input"
          placeholder="ابحث بالاسم أو الهدف..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <Spinner />
      ) : visibleClients.length === 0 ? (
        <p className="empty">
          {clients.length === 0
            ? "لا يوجد متدربين بعد. أضف أول متدرب للبدء."
            : "لا توجد نتائج مطابقة."}
        </p>
      ) : (
        <div className="client-grid">
          {visibleClients.map(({ client, weight, attendance, next, subscription }) => (
            <Link key={client.id} to={`/clients/${client.id}`} className="client-card">
              <div className="client-card-top">
                <span className="avatar">{initial(client.name)}</span>
                <div className="session-main">
                  <h3 className="client-name">{client.name}</h3>
                  <p className="client-goal">
                    <TargetIcon size={14} /> {client.goal || "بدون هدف محدد"}
                  </p>
                </div>
                <SubscriptionBadge status={subscription} />
              </div>

              <div className="client-metrics">
                <div className="metric">
                  <div className="metric-value">{weight ? weight.last : "--"}</div>
                  <div className="metric-label">الوزن (كغ)</div>
                </div>
                <div className="metric">
                  <div className="metric-value">
                    <Delta value={weight?.diff ?? null} />
                  </div>
                  <div className="metric-label">التغيير</div>
                </div>
                <div className="metric">
                  <div className="metric-value">
                    {attendance.rate != null ? `${attendance.rate}%` : "--"}
                  </div>
                  <div className="metric-label">الحضور</div>
                </div>
              </div>

              <div className="client-card-footer">
                <span className="next">
                  <CalendarIcon size={14} />
                  {next
                    ? `${formatDateKey(next.date)} ${next.trainingTime || ""}`
                    : "لا توجد جلسة قادمة"}
                </span>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={(e) => handleDeleteClient(client, e)}
                  aria-label={`حذف ${client.name}`}
                >
                  <TrashIcon size={14} />
                </button>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default ClientsPage;
