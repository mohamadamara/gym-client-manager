import { NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";
import { useAuth } from "../context/auth";
import {
  CalendarIcon,
  DashboardIcon,
  DumbbellIcon,
  LogoutIcon,
  PlayIcon,
  UsersIcon,
  WalletIcon,
} from "./Icons";

const LINKS = [
  { to: "/dashboard", label: "لوحة التحكم", icon: <DashboardIcon /> },
  { to: "/clients", label: "المتدربين", icon: <UsersIcon /> },
  { to: "/appointments", label: "الجلسات", icon: <CalendarIcon /> },
  { to: "/payments", label: "المدفوعات", icon: <WalletIcon /> },
];

function Layout({ children }) {
  const { user, demo, startDemo, stopDemo } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (demo) {
      stopDemo();
      navigate("/dashboard", { replace: true });
      return;
    }
    await signOut(auth);
    navigate("/", { replace: true });
  };

  const handleStartDemo = () => {
    startDemo();
    navigate("/dashboard");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">
            <DumbbellIcon size={22} />
          </span>
          <div>
            <strong>Client Tracker</strong>
            <small>إدارة المتدربين</small>
          </div>
        </div>

        <nav className="nav">
          {LINKS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                "nav-link" + (isActive ? " active" : "")
              }
            >
              {icon}
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-email" title={user?.email}>
            {user?.email}
          </div>
          {!demo && (
            <button className="nav-link demo-link" onClick={handleStartDemo}>
              <PlayIcon />
              <span>عرض تجريبي</span>
            </button>
          )}
          <button className="nav-link logout" onClick={handleLogout}>
            <LogoutIcon />
            <span>{demo ? "خروج من العرض" : "تسجيل الخروج"}</span>
          </button>
        </div>
      </aside>

      <main className="main">
        {demo && (
          <div className="demo-banner">
            <PlayIcon size={18} />
            <span>
              <strong>وضع العرض:</strong> بيانات تجريبية فقط، لا يتم حفظ أي شيء في حسابك.
            </span>
            <button className="btn btn-sm btn-ghost" onClick={handleLogout}>
              خروج من العرض
            </button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export default Layout;
