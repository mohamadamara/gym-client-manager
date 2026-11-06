import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/auth";
import Layout from "./Layout";
import Spinner from "./Spinner";

function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) return <Spinner fullScreen />;
  if (!user) return <Navigate to="/" replace />;

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

export default ProtectedRoute;
