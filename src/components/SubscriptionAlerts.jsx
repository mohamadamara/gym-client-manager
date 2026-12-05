import { Link } from "react-router-dom";
import { formatDateKey } from "../utils/date";
import { formatMoney, reminderMessage } from "../utils/payments";
import { initial } from "../utils/stats";
import SubscriptionBadge from "./SubscriptionBadge";
import WhatsAppButton from "./WhatsAppButton";
import { BellIcon, CheckIcon, PhoneIcon } from "./Icons";

// alerts: [{ client, status }] for subscriptions that ended or end within a few days
function SubscriptionAlerts({ alerts }) {
  if (alerts.length === 0) {
    return (
      <div className="alert-panel alert-panel--clear">
        <CheckIcon size={18} />
        <span>لا توجد اشتراكات منتهية أو قريبة من الانتهاء.</span>
      </div>
    );
  }

  const overdue = alerts.filter((a) => a.status.state === "overdue").length;
  const soon = alerts.length - overdue;

  return (
    <section className="alert-panel" role="alert">
      <div className="alert-head">
        <span className="alert-bell">
          <BellIcon size={20} />
          <span className="alert-count">{alerts.length}</span>
        </span>
        <div className="session-main">
          <h2 className="card-title">تنبيهات الاشتراكات</h2>
          <p className="card-subtitle">
            {overdue > 0 && `${overdue} منتهي`}
            {overdue > 0 && soon > 0 && " · "}
            {soon > 0 && `${soon} قريب من الانتهاء`}
            {" — اضغط واتساب لإرسال تذكير."}
          </p>
        </div>
        <Link to="/payments" className="btn btn-ghost btn-sm">
          كل المدفوعات
        </Link>
      </div>

      <div className="session-list">
        {alerts.map(({ client, status }) => (
          <div
            key={client.id}
            className={`session-row session-row--${status.state === "overdue" ? "missed" : "unmarked"}`}
          >
            <Link to={`/clients/${client.id}`} className="avatar">
              {initial(client.name)}
            </Link>
            <div className="session-main">
              <div className="session-title">
                <Link to={`/clients/${client.id}`}>{client.name}</Link>
              </div>
              <div className="session-meta">
                <span>{status.state === "overdue" ? "انتهى" : "ينتهي"}: {formatDateKey(status.endKey)}</span>
                <span>{formatMoney(client.monthlyFee)} / شهر</span>
              </div>
            </div>
            <div className="session-side btn-row">
              <SubscriptionBadge status={status} />
              {client.phone ? (
                <WhatsAppButton
                  phone={client.phone}
                  text={reminderMessage(client, status)}
                  label="إرسال تذكير"
                />
              ) : (
                <Link to={`/clients/${client.id}`} className="btn btn-ghost btn-sm">
                  <PhoneIcon size={14} /> أضف رقم الهاتف
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default SubscriptionAlerts;
