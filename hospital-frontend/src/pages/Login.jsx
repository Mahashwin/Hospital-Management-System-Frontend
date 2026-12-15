import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { FaHospitalUser } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getAvailableRoles, getHomePathForRole, getLoginUser } from "../services/authServices";

function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("");
    const [roles, setRoles] = useState([]);
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        let mounted = true;
        getAvailableRoles()
            .then((response) => {
                if (mounted) setRoles(response.data || []);
            })
            .catch((requestError) => {
                if (mounted) setError(getApiErrorMessage(requestError, "Login roles could not be loaded."));
            })
            .finally(() => {
                if (mounted) setLoadingRoles(false);
            });
        return () => { mounted = false; };
    }, []);

    const handleLogin = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);
        try {
            const response = await api.post("/auth/login", { username: username.trim(), password, role });
            const user = getLoginUser(response.data);
            if (!user.role) throw new Error("The login response did not include a verified role.");

            localStorage.setItem("token", response.data.token);
            localStorage.setItem("user", JSON.stringify(user));
            navigate(user.passwordChangeRequired ? "/change-password" : getHomePathForRole(user.role), { replace: true });
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Unable to sign in. Please check your credentials and role."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <form className="login-card" onSubmit={handleLogin}>
                <div className="login-brand"><FaHospitalUser /></div>
                <h1>Welcome back</h1>
                <p className="text-secondary mb-4">Sign in to manage hospital operations.</p>
                 {error && <div className="error-alert" role="alert">{error}</div>}
                <label className="form-label" htmlFor="login-role">Role</label>
                <select id="login-role" className="form-select mb-3" value={role} required
                    disabled={loadingRoles || roles.length === 0}
                    onChange={(event) => setRole(event.target.value)}>
                    <option value="" disabled hidden>{loadingRoles ? "Loading roles..." : "Select your role"}</option>
                    {roles.map((item) => (
                        <option value={item} key={item}>
                            {item.charAt(0) + item.slice(1).toLowerCase()}
                        </option>
                    ))}
                </select>
                <label className="form-label" htmlFor="username">Username</label>
                <input id="username" className="form-control mb-3" value={username}
                    autoComplete="username" required onChange={(event) => setUsername(event.target.value)} />
                <label className="form-label" htmlFor="password">Password</label>
                <input id="password" type="password" className="form-control mb-4" value={password}
                    autoComplete="current-password" required onChange={(event) => setPassword(event.target.value)} />
                <button className="btn btn-primary w-100" disabled={loading || loadingRoles || roles.length === 0}>
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>
        </div>
    );
}

export default Login;
