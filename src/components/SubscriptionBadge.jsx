const TONES = {
  active: "done",
  soon: "unmarked",
  overdue: "missed",
  none: "planned",
};

function SubscriptionBadge({ status }) {
  return <span className={`badge badge--${TONES[status.state]}`}>{status.label}</span>;
}

export default SubscriptionBadge;
