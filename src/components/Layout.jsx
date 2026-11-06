import { NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";
import { useAuth } from "../context/auth";
import {
  CalendarIcon,
  DashboardIcon,
  DumbbellIcon,
  LogoutIcon,
  UsersIcon,
} from "./Icons";

const LINKS = [
  { to: "/dashboard", label: "لوحة التحكم", icon: <DashboardIcon /> },
  { to: "/clients", label: "المتدربين", icon: <UsersIcon /> },
  { to: "/appointments", label: "الجلسات", icon: <CalendarIcon /> },
];

function Layout({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/", { replace: true });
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
          <button className="nav-link logout" onClick={handleLogout}>
            <LogoutIcon />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}

export default Layout;
