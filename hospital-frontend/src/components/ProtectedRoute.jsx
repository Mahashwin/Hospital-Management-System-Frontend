import { Navigate } from "react-router-dom";
import { canAccessModule, getAuthenticatedUser, getHomePathForRole } from "../services/authServices";

function ProtectedRoute({ children, path }) {
    const token = localStorage.getItem("token");
    if (!token) {
        return <Navigate to="/" replace />;
    }

    const user = getAuthenticatedUser();
    if (user.passwordChangeRequired && path !== "/change-password") {
        return <Navigate to="/change-password" replace />;
    }
    if (path === "/change-password") {
        return children;
    }
    if (!canAccessModule(user.role, path)) {
        return <Navigate to={getHomePathForRole(user.role)} replace />;
    }

    return children;
}

export default ProtectedRoute;