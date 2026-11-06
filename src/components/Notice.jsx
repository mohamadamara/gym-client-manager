function Notice({ message }) {
  if (!message) return null;
  return (
    <p className={`notice notice--${message.type}`} role="status">
      {message.text}
    </p>
  );
}

export default Notice;
