import { isDemo } from "../services/demo";
import { whatsappLink } from "../utils/payments";
import { MessageIcon } from "./Icons";

// Opens WhatsApp with the message pre-filled; the coach presses send. No paid API involved.
function WhatsAppButton({ phone, text, label = "واتساب", small = true }) {
  const href = whatsappLink(phone, text);
  const className = `btn btn-whatsapp${small ? " btn-sm" : ""}`;

  if (!href) {
    return (
      <span className={`${className} is-disabled`} title="أضف رقم هاتف المتدرب أولاً">
        <MessageIcon size={16} /> {label}
      </span>
    );
  }

  // Demo numbers are made up, so show the message instead of opening WhatsApp.
  if (isDemo()) {
    return (
      <button
        type="button"
        className={className}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          window.alert(`وضع العرض — هذه الرسالة كانت ستُفتح في واتساب:\n\n${text}`);
        }}
      >
        <MessageIcon size={16} /> {label}
      </button>
    );
  }

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
    >
      <MessageIcon size={16} /> {label}
    </a>
  );
}

export default WhatsAppButton;
