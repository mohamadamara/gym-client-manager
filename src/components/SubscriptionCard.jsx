import { useState } from "react";
import { addPayment, deleteRecord, updateRecord } from "../services/clients";
import { checkPayment } from "../utils/validation";
import RowActions from "./RowActions";
import { formatDateKey } from "../utils/date";
import {
  CURRENCY,
  formatMoney,
  nextPeriodStart,
  periodEndFor,
  receiptMessage,
  reminderMessage,
  sortPayments,
  subscriptionStatus,
} from "../utils/payments";
import Notice from "./Notice";
import SubscriptionBadge from "./SubscriptionBadge";
import WhatsAppButton from "./WhatsAppButton";
import { PlusIcon, WalletIcon, XIcon } from "./Icons";

function SubscriptionCard({ client, todayKey, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [savedPayment, setSavedPayment] = useState(null);

  const status = subscriptionStatus(client.payments, todayKey);
  const history = sortPayments(client.payments).reverse();
  const periodEnd = form?.periodStart ? periodEndFor(form.periodStart) : "";

  const openForm = () => {
    setMessage(null);
    setSavedPayment(null);
    setForm({
      id: null,
      amount: client.monthlyFee ?? "",
      paidAt: todayKey,
      periodStart: nextPeriodStart(client.payments, todayKey),
    });
  };

  const openEdit = (p) => {
    setMessage(null);
    setSavedPayment(null);
    setForm({ id: p.id, amount: p.amount ?? "", paidAt: p.paidAt || "", periodStart: p.periodStart || "" });
  };

  const handleDelete = async (p) => {
    const label = `${formatMoney(p.amount)} — ${formatDateKey(p.paidAt)}`;
    if (!window.confirm(`حذف الدفعة "${label}"؟ لا يمكن التراجع.`)) return;
    try {
      await deleteRecord(client.id, "payments", p.id);
      if (form?.id === p.id) setForm(null);
      setSavedPayment(null);
      setMessage({ type: "success", text: "تم حذف الدفعة." });
      await onSaved();
    } catch (error) {
      console.error("Error deleting payment:", error);
      setMessage({ type: "error", text: "فشل في حذف الدفعة." });
    }
  };

  const updateField = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    const problem = checkPayment(form);
    if (problem) {
      setMessage({ type: "error", text: problem });
      return;
    }
    setSaving(true);
    try {
      const payment = {
        amount: Number(form.amount),
        paidAt: form.paidAt,
        periodStart: form.periodStart,
        periodEnd,
      };
      if (form.id) await updateRecord(client.id, "payments", form.id, payment);
      else await addPayment(client.id, payment);
      setMessage({
        type: "success",
        text: form.id ? "تم تعديل الدفعة." : "تم تسجيل الدفعة. أرسل الإيصال للمتدرب:",
      });
      setSavedPayment(form.id ? null : payment);
      setForm(null);
      await onSaved();
    } catch (error) {
      console.error("Error saving payment:", error);
      setMessage({
        type: "error",
        text:
          error.code === "permission-denied"
            ? "قواعد Firestore لا تسمح بحفظ المدفوعات بعد. حدّث القواعد من Firebase Console."
            : "فشل في تسجيل الدفعة.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <WalletIcon /> الاشتراك والمدفوعات
          </h2>
          <p className="card-subtitle">اشتراك شهري · {formatMoney(client.monthlyFee)}</p>
        </div>
        <SubscriptionBadge status={status} />
      </div>

      <div className="chart-summary">
        <div className="metric">
          <div className="metric-value">{formatMoney(client.monthlyFee)}</div>
          <div className="metric-label">قيمة الاشتراك</div>
        </div>
        <div className="metric">
          <div className="metric-value">{formatDateKey(status.endKey)}</div>
          <div className="metric-label">ينتهي الاشتراك</div>
        </div>
        <div className="metric">
          <div className="metric-value">
            {status.days == null ? "--" : status.days < 0 ? `متأخر ${-status.days}` : status.days}
          </div>
          <div className="metric-label">أيام متبقية</div>
        </div>
      </div>

      <div className="btn-row">
        {form ? (
          <button className="btn btn-ghost" onClick={() => setForm(null)}>
            <XIcon size={18} /> إلغاء
          </button>
        ) : (
          <button className="btn btn-primary" onClick={openForm}>
            <PlusIcon size={18} /> تسجيل دفعة
          </button>
        )}
        <WhatsAppButton
          phone={client.phone}
          text={reminderMessage(client, status)}
          label="إرسال تذكير بالدفع"
          small={false}
        />
      </div>

      {form && (
        <form onSubmit={handleSave} style={{ marginTop: 18 }}>
          {form.id && <p className="card-subtitle" style={{ marginBottom: 12 }}>تعديل دفعة مسجلة</p>}
          <div className="form-grid">
            <div className="field">
              <label>المبلغ ({CURRENCY})</label>
              <input
                className="input"
                type="number"
                value={form.amount}
                onChange={updateField("amount")}
              />
            </div>
            <div className="field">
              <label>تاريخ الدفع</label>
              <input
                className="input"
                type="date"
                value={form.paidAt}
                onChange={updateField("paidAt")}
              />
            </div>
            <div className="field">
              <label>بداية الشهر المدفوع</label>
              <input
                className="input"
                type="date"
                value={form.periodStart}
                onChange={updateField("periodStart")}
              />
            </div>
            <div className="field">
              <label>نهاية الشهر المدفوع</label>
              <div className="input">{formatDateKey(periodEnd)}</div>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "جاري الحفظ..." : form.id ? "حفظ التعديلات" : "حفظ الدفعة"}
            </button>
          </div>
        </form>
      )}

      {message && (
        <div className="btn-row" style={{ marginTop: 14 }}>
          <Notice message={message} />
          {savedPayment && (
            <WhatsAppButton
              phone={client.phone}
              text={receiptMessage(client, savedPayment)}
              label="إرسال الإيصال"
            />
          )}
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        {history.length === 0 ? (
          <p className="empty">لا توجد دفعات مسجلة بعد.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>تاريخ الدفع</th>
                  <th>المبلغ</th>
                  <th>الفترة</th>
                  <th>إيصال</th>
                  <th>تعديل</th>
                </tr>
              </thead>
              <tbody>
                {history.map((p) => (
                  <tr key={p.id}>
                    <td>{formatDateKey(p.paidAt)}</td>
                    <td className="strong">{formatMoney(p.amount)}</td>
                    <td>
                      {formatDateKey(p.periodStart)} ← {formatDateKey(p.periodEnd)}
                    </td>
                    <td>
                      <WhatsAppButton
                        phone={client.phone}
                        text={receiptMessage(client, p)}
                        label="إرسال"
                      />
                    </td>
                    <td>
                      <RowActions
                        label="الدفعة"
                        onEdit={() => openEdit(p)}
                        onDelete={() => handleDelete(p)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default SubscriptionCard;
