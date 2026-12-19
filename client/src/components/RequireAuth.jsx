import { Navigate, Outlet } from "react-router-dom";
import { getToken } from "../api.js";

// Страницы внутри этого маршрута доступны только после входа
export default function RequireAuth() {
  return getToken() ? <Outlet /> : <Navigate to="/login" replace />;
}
