// Catch obvious typos (e.g. 800 instead of 80) before they are saved.
// Each check returns an Arabic error message, or null when the value is fine.

const RANGES = {
  height: { label: "الطول", min: 100, max: 250, unit: "سم" },
  weight: { label: "الوزن", min: 25, max: 300, unit: "كغ" },
  hip: { label: "الورك", min: 40, max: 250, unit: "سم" },
  waist: { label: "الخصر", min: 40, max: 250, unit: "سم" },
  chest: { label: "الصدر", min: 40, max: 250, unit: "سم" },
  hands: { label: "الذراعين", min: 10, max: 80, unit: "سم" },
  stomach: { label: "البطن", min: 40, max: 250, unit: "سم" },
};

export function checkMeasurement(values) {
  if (!values.height || !values.weight) return "الرجاء إدخال الطول والوزن.";
  for (const [key, range] of Object.entries(RANGES)) {
    if (values[key] === "" || values[key] == null) continue;
    const n = Number(values[key]);
    if (Number.isNaN(n) || n < range.min || n > range.max) {
      return `قيمة ${range.label} غير منطقية (${values[key]}). يجب أن تكون بين ${range.min} و ${range.max} ${range.unit}.`;
    }
  }
  return null;
}

export function checkSession(values) {
  if (!values.date || !values.trainingFocus?.trim()) {
    return "الرجاء تحديد التاريخ ونوع التدريب.";
  }
  const year = Number(values.date.slice(0, 4));
  if (year < 2020 || year > 2100) return "تاريخ الجلسة غير صحيح.";
  return null;
}

export function checkPayment(values) {
  const amount = Number(values.amount);
  if (!values.amount || Number.isNaN(amount) || amount <= 0) {
    return "الرجاء إدخال مبلغ صحيح أكبر من صفر.";
  }
  if (amount > 10000) return `المبلغ ${values.amount} ₪ كبير جداً. تأكد من الرقم.`;
  if (!values.paidAt || !values.periodStart) return "الرجاء إدخال تاريخ الدفع وبداية الشهر.";
  return null;
}

export function checkClient(values) {
  if (!values.name?.trim()) return "اسم المتدرب مطلوب.";
  if (values.age !== "" && values.age != null) {
    const age = Number(values.age);
    if (Number.isNaN(age) || age < 5 || age > 100) return "العمر غير منطقي.";
  }
  if (values.monthlyFee !== "" && values.monthlyFee != null) {
    const fee = Number(values.monthlyFee);
    if (Number.isNaN(fee) || fee < 0 || fee > 10000) return "قيمة الاشتراك غير منطقية.";
  }
  if (values.phone && values.phone.replace(/\D/g, "").length < 9) {
    return "رقم الهاتف قصير جداً. تأكد من الرقم.";
  }
  return null;
}
