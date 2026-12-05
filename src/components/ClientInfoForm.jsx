import { useState } from "react";
import { updateClient } from "../services/clients";
import { CURRENCY } from "../utils/payments";
import { checkClient } from "../utils/validation";
import Notice from "./Notice";
import { EditIcon } from "./Icons";

function ClientInfoForm({ client, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: client.name || "",
    age: client.age ?? "",
    goal: client.goal || "",
    phone: client.phone || "",
    monthlyFee: client.monthlyFee ?? "",
    notes: client.notes || "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const updateField = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    const problem = checkClient(form);
    if (problem) {
      setMessage({ type: "error", text: problem });
      return;
    }
    setSaving(true);
    try {
      await updateClient(client.id, {
        name: form.name.trim(),
        age: form.age === "" ? null : Number(form.age),
        goal: form.goal,
        phone: form.phone.trim(),
        monthlyFee: form.monthlyFee === "" ? null : Number(form.monthlyFee),
        notes: form.notes,
      });
      await onSaved();
    } catch (error) {
      console.error("Error updating client:", error);
      setMessage({ type: "error", text: "فشل في حفظ البيانات." });
      setSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={handleSave}>
      <div className="card-header">
        <h2 className="card-title">
          <EditIcon /> تعديل بيانات المتدرب
        </h2>
      </div>
      <div className="form-grid">
        <div className="field">
          <label>الاسم</label>
          <input className="input" value={form.name} onChange={updateField("name")} />
        </div>
        <div className="field">
          <label>العمر</label>
          <input
            className="input"
            type="number"
            value={form.age}
            onChange={updateField("age")}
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
            value={form.monthlyFee}
            onChange={updateField("monthlyFee")}
          />
        </div>
        <div className="field full">
          <label>الهدف</label>
          <input className="input" value={form.goal} onChange={updateField("goal")} />
        </div>
        <div className="field full">
          <label>ملاحظات</label>
          <textarea className="input" value={form.notes} onChange={updateField("notes")} />
        </div>
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
        </button>
        <button className="btn btn-ghost" type="button" onClick={onCancel}>
          إلغاء
        </button>
        <Notice message={message} />
      </div>
    </form>
  );
}

export default ClientInfoForm;
