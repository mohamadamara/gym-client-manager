import { tsToDate } from "./date";

export function sortMeasurements(measurements) {
  const seconds = (m) => m.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER;
  return [...measurements].sort((a, b) => seconds(a) - seconds(b));
}

export function latestMeasurementDate(measurements) {
  const sorted = sortMeasurements(measurements);
  return sorted.length ? tsToDate(sorted[sorted.length - 1].createdAt) : null;
}

export function sortSessions(sessions, direction = "asc") {
  const key = (s) => (s.date || "9999-99-99") + (s.trainingTime || "");
  const sorted = [...sessions].sort((a, b) => key(a).localeCompare(key(b)));
  return direction === "asc" ? sorted : sorted.reverse();
}

// done / missed are set by the coach; past sessions without a status still need marking.
export function sessionState(session, todayKey) {
  if (session.isMeeting) return "meeting";
  if (session.status === "done" || session.status === "missed") {
    return session.status;
  }
  if (session.date && session.date < todayKey) return "unmarked";
  if (session.date === todayKey) return "today";
  return "planned";
}

export function attendanceStats(sessions) {
  const marked = sortSessions(
    sessions.filter((s) => s.status === "done" || s.status === "missed")
  );
  const done = marked.filter((s) => s.status === "done").length;
  const missed = marked.length - done;

  let streak = 0;
  for (let i = marked.length - 1; i >= 0 && marked[i].status === "done"; i--) {
    streak++;
  }

  return {
    done,
    missed,
    streak,
    rate: marked.length ? Math.round((done / marked.length) * 100) : null,
  };
}

export function metricChange(sortedMeasurements, key) {
  const withValue = sortedMeasurements.filter((m) => m[key] != null);
  if (withValue.length === 0) return null;
  const first = withValue[0][key];
  const last = withValue[withValue.length - 1][key];
  return { first, last, diff: Number((last - first).toFixed(1)) };
}

export function bmiCategory(bmi) {
  if (!bmi) return null;
  if (bmi < 18.5) return { label: "نقص في الوزن", tone: "warn" };
  if (bmi < 25) return { label: "وزن طبيعي", tone: "good" };
  if (bmi < 30) return { label: "زيادة في الوزن", tone: "warn" };
  return { label: "سمنة", tone: "bad" };
}

export function nextSessionFor(client, todayKey) {
  const upcoming = sortSessions(
    client.schedules.filter((s) => s.date && s.date >= todayKey)
  );
  if (upcoming.length) return upcoming[0];
  if (client.nextMeetingDate && client.nextMeetingDate >= todayKey) {
    return {
      date: client.nextMeetingDate,
      trainingTime: client.nextMeetingTime,
      trainingFocus: "موعد متابعة",
    };
  }
  return null;
}

export function withSessionStatus(clients, clientId, sessionId, status) {
  return clients.map((client) =>
    client.id !== clientId
      ? client
      : {
          ...client,
          schedules: client.schedules.map((s) =>
            s.id === sessionId ? { ...s, status } : s
          ),
        }
  );
}

export function initial(name) {
  return name ? name.trim().charAt(0).toUpperCase() : "؟";
}
