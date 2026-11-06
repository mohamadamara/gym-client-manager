function Spinner({ fullScreen = false, label = "جاري التحميل..." }) {
  return (
    <div className={fullScreen ? "splash" : "loading"}>
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export default Spinner;
