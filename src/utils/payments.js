import { addDays, daysBetweenKeys, formatDate, fromDateKey, toDateKey } from "./date";

export const CURRENCY = "₪";

// Local numbers like 05x... get this country code for WhatsApp links.
const DEFAULT_COUNTRY_CODE = "972";
const ENDING_SOON_DAYS = 5;

export function formatMoney(amount) {
  return amount == null || amount === "" ? "--" : `${amount} ${CURRENCY}`;
}

function longDate(key) {
  return key ? formatDate(fromDateKey(key)) : "--";
}

export function periodEndFor(startKey) {
  const end = fromDateKey(startKey);
  end.setMonth(end.getMonth() + 1);
  end.setDate(end.getDate() - 1);
  return toDateKey(end);
}

export function sortPayments(payments) {
  return [...payments].sort((a, b) =>
    (a.periodEnd || "").localeCompare(b.periodEnd || "")
  );
}

export function subscriptionStatus(payments, todayKey) {
  const sorted = sortPayments(payments);
  const last = sorted[sorted.length - 1];
  if (!last?.periodEnd) {
    return { state: "none", label: "لا يوجد اشتراك", days: null, endKey: null };
  }

  const days = daysBetweenKeys(todayKey, last.periodEnd);
  const base = { days, endKey: last.periodEnd };
  if (days < 0) return { ...base, state: "overdue", label: `متأخر ${-days} يوم` };
  if (days <= ENDING_SOON_DAYS) {
    return {
      ...base,
      state: "soon",
      label: days === 0 ? "ينتهي اليوم" : `ينتهي بعد ${days} يوم`,
    };
  }
  return { ...base, state: "active", label: "اشتراك فعّال" };
}

// Continue right after the last period unless it lapsed more than a month ago.
export function nextPeriodStart(payments, todayKey) {
  const { endKey, days } = subscriptionStatus(payments, todayKey);
  if (!endKey || days < -31) return todayKey;
  return toDateKey(addDays(fromDateKey(endKey), 1));
}

export function monthIncome(clients, todayKey) {
  const month = todayKey.slice(0, 7);
  return clients
    .flatMap((c) => c.payments)
    .filter((p) => p.paidAt?.startsWith(month))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
}

export function normalizePhone(phone) {
  let digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = DEFAULT_COUNTRY_CODE + digits.slice(1);
  return digits.length >= 8 ? digits : "";
}

export function whatsappLink(phone, text) {
  const digits = normalizePhone(phone);
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null;
}

export function reminderMessage(client, status) {
  const lines = [`مرحباً ${client.name} 👋`];
  if (status.state === "overdue") {
    lines.push(`نود تذكيرك بأن اشتراكك الشهري انتهى بتاريخ ${longDate(status.endKey)}.`);
  } else if (status.endKey) {
    lines.push(`نود تذكيرك بأن اشتراكك الشهري ينتهي بتاريخ ${longDate(status.endKey)}.`);
  } else {
    lines.push("نود تذكيرك بدفع الاشتراك الشهري.");
  }
  if (client.monthlyFee) lines.push(`قيمة الاشتراك: ${formatMoney(client.monthlyFee)}`);
  lines.push("شكراً لك، ونراك في التمرين 💪");
  return lines.join("\n");
}

export function receiptMessage(client, payment) {
  return [
    `مرحباً ${client.name} 👋`,
    `تم استلام دفعة بقيمة ${formatMoney(payment.amount)} بتاريخ ${longDate(payment.paidAt)}.`,
    `اشتراكك فعّال من ${longDate(payment.periodStart)} حتى ${longDate(payment.periodEnd)}.`,
    "شكراً لك 💪",
  ].join("\n");
}
