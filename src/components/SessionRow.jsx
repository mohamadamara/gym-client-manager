import { Link } from "react-router-dom";
import { formatDateKey } from "../utils/date";
import { initial, sessionState } from "../utils/stats";
import { CalendarIcon, CheckIcon, ClockIcon, XIcon } from "./Icons";
import RowActions from "./RowActions";

const BADGES = {
  planned: "مجدولة",
  today: "اليوم",
  done: "حضر",
  missed: "غاب",
  unmarked: "بانتظار التسجيل",
  meeting: "موعد متابعة",
};

export function StatusBadge({ state }) {
  return <span className={`badge badge--${state}`}>{BADGES[state]}</span>;
}

function SessionRow({ session, todayKey, onStatus, onEdit, onDelete, showClient = true }) {
  const state = sessionState(session, todayKey);
  const canMark =
    onStatus && !session.isMeeting && session.date && session.date <= todayKey;

  const toggle = (status) =>
    onStatus(session, session.status === status ? null : status);

  return (
    <div className={`session-row session-row--${state}`}>
      {showClient && (
        <Link to={`/clients/${session.clientId}`} className="avatar">
          {initial(session.clientName)}
        </Link>
      )}

      <div className="session-main">
        <div className="session-title">
          {showClient ? (
            <Link to={`/clients/${session.clientId}`}>
              {session.clientName}
            </Link>
          ) : (
            session.trainingFocus || "تدريب"
          )}
        </div>
        <div className="session-meta">
          {showClient && (
            <span className="session-focus">
              {session.trainingFocus || "تدريب"}
            </span>
          )}
          <span>
            <CalendarIcon size={14} /> {formatDateKey(session.date)}
          </span>
          {session.trainingTime && (
            <span>
              <ClockIcon size={14} /> {session.trainingTime}
            </span>
          )}
        </div>
        {session.notes && <p className="session-notes">{session.notes}</p>}
      </div>

      <div className="session-side btn-row">
        {onEdit && (
          <RowActions
            label="الجلسة"
            onEdit={() => onEdit(session)}
            onDelete={() => onDelete(session)}
          />
        )}
        {canMark ? (
          <div className="status-buttons">
            <button
              className={`status-btn done${session.status === "done" ? " active" : ""}`}
              onClick={() => toggle("done")}
            >
              <CheckIcon size={16} /> حضر
            </button>
            <button
              className={`status-btn missed${session.status === "missed" ? " active" : ""}`}
              onClick={() => toggle("missed")}
            >
              <XIcon size={16} /> غاب
            </button>
          </div>
        ) : (
          <StatusBadge state={state} />
        )}
      </div>
    </div>
  );
}

export default SessionRow;
