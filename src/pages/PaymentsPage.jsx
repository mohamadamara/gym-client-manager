import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import { fetchClientsWithData } from "../services/clients";
import { formatDateKey, toDateKey } from "../utils/date";
import {
  formatMoney,
  monthIncome,
  receiptMessage,
  reminderMessage,
  subscriptionStatus,
} from "../utils/payments";
import { initial } from "../utils/stats";
import Notice from "../components/Notice";
import Spinner from "../components/Spinner";
import StatCard from "../components/StatCard";
import SubscriptionBadge from "../components/SubscriptionBadge";
import WhatsAppButton from "../components/WhatsAppButton";
import { CheckIcon, ClockIcon, WalletIcon, XIcon } from "../components/Icons";

const URGENCY = { overdue: 0, soon: 1, none: 2, active: 3 };

function PaymentsPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setClients(await fetchClientsWithData(user.uid));
      } catch (err) {
        console.error("Error loading payments:", err);
        setError({ type: "error", text: "تعذّر تحميل المدفوعات." });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) return <Spinner />;

  const todayKey = toDateKey();
  const rows = clients
    .map((client) => ({ client, status: subscriptionStatus(client.payments, todayKey) }))
    .sort(
      (a, b) =>
        URGENCY[a.status.state] - URGENCY[b.status.state] ||
        (a.status.days ?? 0) - (b.status.days ?? 0)
    );
  const count = (state) => rows.filter((r) => r.status.state === state).length;

  const recentPayments = clients
    .flatMap((client) => client.payments.map((p) => ({ ...p, client })))
    .sort((a, b) => (b.paidAt || "").localeCompare(a.paidAt || ""))
    .slice(0, 10);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">الاشتراكات</p>
          <h1 className="page-title">المدفوعات</h1>
          <p className="page-subtitle">
            تابع الاشتراكات الشهرية وأرسل التذكيرات والإيصالات عبر واتساب.
          </p>
        </div>
      </header>

      <Notice message={error} />

      <section className="stats-grid">
        <StatCard
          tone="accent"
          icon={<WalletIcon />}
          label="دخل هذا الشهر"
          value={monthIncome(clients, todayKey)}
          unit="₪"
        />
        <StatCard tone="green" icon={<CheckIcon />} label="اشتراكات فعّالة" value={count("active")} />
        <StatCard tone="orange" icon={<ClockIcon />} label="تنتهي قريباً" value={count("soon")} />
        <StatCard
          tone="blue"
          icon={<XIcon />}
          label="متأخرة أو بدون اشتراك"
          value={count("overdue") + count("none")}
        />
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <WalletIcon /> حالة الاشتراكات
          </h2>
        </div>
        {rows.length === 0 ? (
          <p className="empty">لا يوجد متدربين بعد.</p>
        ) : (
          <div className="session-list">
            {rows.map(({ client, status }) => (
              <div key={client.id} className={`session-row session-row--${rowTone(status.state)}`}>
                <Link to={`/clients/${client.id}`} className="avatar">
                  {initial(client.name)}
                </Link>
                <div className="session-main">
                  <div className="session-title">
                    <Link to={`/clients/${client.id}`}>{client.name}</Link>
                  </div>
                  <div className="session-meta">
                    <span>{formatMoney(client.monthlyFee)} / شهر</span>
                    {status.endKey && <span>ينتهي: {formatDateKey(status.endKey)}</span>}
                    {!client.phone && <span>لا يوجد رقم هاتف</span>}
                  </div>
                </div>
                <div className="session-side btn-row">
                  <SubscriptionBadge status={status} />
                  <WhatsAppButton
                    phone={client.phone}
                    text={reminderMessage(client, status)}
                    label="تذكير"
                  />
                  <Link to={`/clients/${client.id}`} className="btn btn-ghost btn-sm">
                    تسجيل دفعة
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <CheckIcon /> آخر الدفعات
          </h2>
        </div>
        {recentPayments.length === 0 ? (
          <p className="empty">لا توجد دفعات مسجلة بعد. سجّل الدفعات من ملف كل متدرب.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>المتدرب</th>
                  <th>تاريخ الدفع</th>
                  <th>المبلغ</th>
                  <th>الفترة</th>
                  <th>إيصال</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/clients/${p.client.id}`}>{p.client.name}</Link>
                    </td>
                    <td>{formatDateKey(p.paidAt)}</td>
                    <td className="strong">{formatMoney(p.amount)}</td>
                    <td>
                      {formatDateKey(p.periodStart)} ← {formatDateKey(p.periodEnd)}
                    </td>
                    <td>
                      <WhatsAppButton
                        phone={p.client.phone}
                        text={receiptMessage(p.client, p)}
                        label="إرسال"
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

function rowTone(state) {
  return { overdue: "missed", soon: "unmarked", active: "done", none: "planned" }[state];
}

export default PaymentsPage;
