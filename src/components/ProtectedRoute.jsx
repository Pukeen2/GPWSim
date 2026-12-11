import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { configured, loading, user } = useAuth();
  const location = useLocation();

  if (!configured) return children;
  if (loading) return <main className="auth-state">Ładowanie sesji…</main>;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
