import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import { fetchClientsWithData, setSessionStatus } from "../services/clients";
import { addDays, daysSince, formatToday, toDateKey } from "../utils/date";
import {
  attendanceStats,
  initial,
  latestMeasurementDate,
  sortSessions,
  withSessionStatus,
} from "../utils/stats";
import { monthIncome, subscriptionStatus } from "../utils/payments";
import SessionRow from "../components/SessionRow";
import SubscriptionAlerts from "../components/SubscriptionAlerts";
import Spinner from "../components/Spinner";
import Notice from "../components/Notice";
import StatCard from "../components/StatCard";
import {
  ActivityIcon,
  CalendarIcon,
  FlameIcon,
  TrendIcon,
  UsersIcon,
  WalletIcon,
} from "../components/Icons";

const CHECK_IN_DAYS = 14;

function DashboardPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setClients(await fetchClientsWithData(user.uid));
      } catch (err) {
        console.error("Error loading dashboard:", err);
        setError({ type: "error", text: "تعذّر تحميل البيانات." });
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
  const weekEndKey = toDateKey(addDays(new Date(), 6));
  const monthAgoKey = toDateKey(addDays(new Date(), -30));

  const sessions = clients.flatMap((client) =>
    client.schedules.map((s) => ({
      ...s,
      clientId: client.id,
      clientName: client.name,
    }))
  );

  const todaySessions = sortSessions(sessions.filter((s) => s.date === todayKey));
  const weekCount = sessions.filter(
    (s) => s.date >= todayKey && s.date <= weekEndKey
  ).length;
  const unmarked = sortSessions(
    sessions.filter((s) => s.date && s.date < todayKey && !s.status),
    "desc"
  );
  const upcoming = sortSessions(sessions.filter((s) => s.date > todayKey)).slice(0, 5);
  const monthStats = attendanceStats(
    sessions.filter((s) => s.date >= monthAgoKey && s.date <= todayKey)
  );

  const needCheckIn = clients
    .map((client) => ({
      client,
      days: daysSince(latestMeasurementDate(client.measurements)),
    }))
    .filter(({ days }) => days === null || days >= CHECK_IN_DAYS)
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity));

  const paymentsDue = clients
    .map((client) => ({ client, status: subscriptionStatus(client.payments, todayKey) }))
    .filter(({ status }) => status.state === "overdue" || status.state === "soon")
    .sort((a, b) => a.status.days - b.status.days);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{formatToday()}</p>
          <h1 className="page-title">جاهز لتمرين اليوم؟</h1>
          <p className="page-subtitle">نظرة سريعة على متدربيك وجلساتهم.</p>
        </div>
        <Link to="/clients" className="btn btn-primary">
          <UsersIcon size={18} /> إدارة المتدربين
        </Link>
      </header>

      <Notice message={error} />

      <SubscriptionAlerts alerts={paymentsDue} />

      <section className="stats-grid">
        <StatCard
          tone="accent"
          icon={<FlameIcon />}
          label="جلسات اليوم"
          value={todaySessions.length}
          hint={`${todaySessions.filter((s) => s.status === "done").length} مكتملة`}
        />
        <StatCard
          tone="blue"
          icon={<CalendarIcon />}
          label="جلسات هذا الأسبوع"
          value={weekCount}
          hint="خلال 7 أيام القادمة"
        />
        <StatCard
          tone="green"
          icon={<TrendIcon />}
          label="نسبة الحضور"
          value={monthStats.rate ?? "--"}
          unit={monthStats.rate != null ? "%" : ""}
          hint={`آخر 30 يوم: ${monthStats.done} حضور · ${monthStats.missed} غياب`}
        />
        <StatCard
          tone="orange"
          icon={<UsersIcon />}
          label="إجمالي المتدربين"
          value={clients.length}
          hint={`${needCheckIn.length} بحاجة لقياس جديد`}
        />
        <StatCard
          icon={<WalletIcon />}
          label="دخل هذا الشهر"
          value={monthIncome(clients, todayKey)}
          unit="₪"
          hint={`${paymentsDue.length} اشتراك يحتاج متابعة`}
        />
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FlameIcon /> جلسات اليوم
            </h2>
            <span className="count-pill">{todaySessions.length}</span>
          </div>
          {todaySessions.length === 0 ? (
            <p className="empty">لا توجد جلسات اليوم. يوم راحة!</p>
          ) : (
            <div className="session-list">
              {todaySessions.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  todayKey={todayKey}
                  onStatus={handleStatus}
                />
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <CalendarIcon /> الجلسات القادمة
            </h2>
            <Link to="/appointments" className="btn btn-ghost btn-sm">
              عرض الكل
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="empty">لا توجد جلسات قادمة.</p>
          ) : (
            <div className="session-list">
              {upcoming.map((s) => (
                <SessionRow key={s.id} session={s} todayKey={todayKey} />
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <ActivityIcon /> بانتظار تسجيل الحضور
              </h2>
              <p className="card-subtitle">جلسات سابقة لم يُسجَّل حضورها بعد.</p>
            </div>
            <span className="count-pill">{unmarked.length}</span>
          </div>
          {unmarked.length === 0 ? (
            <p className="empty">كل الجلسات مسجّلة. عمل رائع!</p>
          ) : (
            <div className="session-list">
              {unmarked.slice(0, 6).map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  todayKey={todayKey}
                  onStatus={handleStatus}
                />
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <TrendIcon /> بحاجة لقياس جديد
              </h2>
              <p className="card-subtitle">
                لم يُسجَّل لهم قياس منذ {CHECK_IN_DAYS} يوماً أو أكثر.
              </p>
            </div>
            <span className="count-pill">{needCheckIn.length}</span>
          </div>
          {needCheckIn.length === 0 ? (
            <p className="empty">جميع المتدربين لديهم قياسات حديثة.</p>
          ) : (
            <div className="session-list">
              {needCheckIn.slice(0, 6).map(({ client, days }) => (
                <Link
                  key={client.id}
                  to={`/clients/${client.id}`}
                  className="session-row session-row--unmarked"
                >
                  <span className="avatar">{initial(client.name)}</span>
                  <div className="session-main">
                    <div className="session-title">{client.name}</div>
                    <div className="session-meta">
                      {days === null ? "لا توجد قياسات بعد" : `آخر قياس قبل ${days} يوم`}
                    </div>
                  </div>
                  <span className="btn btn-ghost btn-sm">إضافة قياس</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default DashboardPage;
