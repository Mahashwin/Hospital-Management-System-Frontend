import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { getApiErrorMessage } from "../services/apiError";
import { changePassword, getHomePathForRole, getLoginUser } from "../services/authServices";

function ChangePassword() {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        if (newPassword !== confirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        setSaving(true);
        try {
            const response = await changePassword(currentPassword, newPassword);
            const user = getLoginUser(response.data);
            localStorage.setItem("token", response.data.token);
            localStorage.setItem("user", JSON.stringify(user));
            setSuccess("Password changed successfully.");
            navigate(getHomePathForRole(user.role), { replace: true });
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Your password could not be changed."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <AppLayout title="Change Password" subtitle="Choose a private password for your account">
            {error && <div className="error-alert" role="alert">{error}</div>}
            {success && <div className="alert alert-success" role="status">{success}</div>}
            <form className="form-grid" onSubmit={handleSubmit}>
                <div className="form-field">
                    <label className="form-label" htmlFor="current-password">Current password</label>
                    <input id="current-password" className="form-control" type="password"
                        autoComplete="current-password" required value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)} />
                </div>
                <div className="form-field">
                    <label className="form-label" htmlFor="new-password">New password</label>
                    <input id="new-password" className="form-control" type="password"
                        autoComplete="new-password" minLength="8" maxLength="72" required value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)} />
                </div>
                <div className="form-field">
                    <label className="form-label" htmlFor="confirm-password">Confirm new password</label>
                    <input id="confirm-password" className="form-control" type="password"
                        autoComplete="new-password" minLength="8" maxLength="72" required value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)} />
                </div>
                <div className="form-field form-field-wide">
                    <button className="btn btn-primary" type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Change password"}
                    </button>
                </div>
            </form>
        </AppLayout>
    );
}

export default ChangePassword;
