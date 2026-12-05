import { EditIcon, TrashIcon } from "./Icons";

function RowActions({ label, onEdit, onDelete }) {
  return (
    <div className="row-actions">
      <button
        type="button"
        className="icon-btn"
        onClick={onEdit}
        title={`تعديل ${label}`}
        aria-label={`تعديل ${label}`}
      >
        <EditIcon size={15} />
      </button>
      <button
        type="button"
        className="icon-btn icon-btn--danger"
        onClick={onDelete}
        title={`حذف ${label}`}
        aria-label={`حذف ${label}`}
      >
        <TrashIcon size={15} />
      </button>
    </div>
  );
}

export default RowActions;
