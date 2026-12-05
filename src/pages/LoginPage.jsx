import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../services/firebase";
import { useAuth } from "../context/auth";
import Notice from "../components/Notice";
import Spinner from "../components/Spinner";
import { DumbbellIcon, PlayIcon } from "../components/Icons";

function LoginPage() {
  const { user, loading, startDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  if (loading) return <Spinner fullScreen />;
  if (user) return <Navigate to="/dashboard" replace />;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/dashboard", { replace: true });
    } catch {
      setError({ type: "error", text: "البريد الإلكتروني أو كلمة المرور غير صحيحة." });
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <form onSubmit={handleLogin} className="login-card">
        <div className="login-brand">
          <span className="brand-icon">
            <DumbbellIcon size={32} />
          </span>
          <h1>Client Tracker</h1>
          <p>سجّل دخولك لمتابعة متدربيك وتقدّمهم.</p>
        </div>

        <Notice message={error} />

        <div className="field">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="password">كلمة المرور</label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "جاري الدخول..." : "تسجيل الدخول"}
        </button>

        <div className="login-divider">أو</div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            startDemo();
            navigate("/dashboard", { replace: true });
          }}
        >
          <PlayIcon size={18} /> جرّب وضع العرض (بيانات تجريبية)
        </button>
      </form>
    </div>
  );
}

export default LoginPage;
