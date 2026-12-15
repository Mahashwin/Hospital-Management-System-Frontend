import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { FaSignOutAlt, FaHospital, FaKey, FaUserCircle, FaTimes } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getAuthenticatedUser, getHomePathForRole, getMyProfile } from "../services/authServices";

function Navbar() {

    const navigate = useNavigate();
    const user = getAuthenticatedUser();
    const homePath = getHomePathForRole(user.role);
    const username = user.username || user.sub;
    const [showProfile, setShowProfile] = useState(false);
    const [profile, setProfile] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState("");

    useEffect(() => {
        if (!showProfile || profile) return undefined;
        let active = true;
        setProfileError("");
        setProfileLoading(true);
        getMyProfile()
            .then((response) => {
                if (active) setProfile(response.data);
            })
            .catch((requestError) => {
                if (active) setProfileError(getApiErrorMessage(requestError, "Your profile could not be loaded."));
            })
            .finally(() => {
                if (active) setProfileLoading(false);
            });
        return () => { active = false; };
    }, [showProfile, profile]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setShowProfile(false);
        navigate("/");
    };

    const profileDetails = profile || { username, role: user.role, email: user.email };
    const profileRole = profileDetails.role || "—";
    const displayRole = profileRole === "—"
        ? profileRole
        : profileRole.charAt(0).toUpperCase() + profileRole.slice(1).toLowerCase();

    return (
        <>
        <nav className="navbar hms-navbar">

            <div className="container-fluid">

                <Link to={homePath} className="navbar-brand d-flex align-items-center gap-2 text-decoration-none">
                    <FaHospital /> Hospital Management System
                </Link>

                <div className="d-flex align-items-center gap-2">
                    {username && (
                        <button type="button" className="navbar-user" title="View profile"
                            aria-label={`View profile for ${username}`} onClick={() => setShowProfile(true)}>
                            <FaUserCircle aria-hidden="true" />
                            <span className="navbar-user-name">{username}</span>
                        </button>
                    )}
                </div>

            </div>

        </nav>

        {showProfile && (
            <div className="hms-dialog-overlay" onMouseDown={(event) => {
                if (event.target === event.currentTarget) setShowProfile(false);
            }}>
                <section className="hms-dialog navbar-profile-dialog" role="dialog" aria-modal="true"
                    aria-labelledby="navbar-profile-title">
                    <header className="hms-dialog-header">
                        <div>
                            <h2 id="navbar-profile-title">Profile</h2>
                            <p>Your account information</p>
                        </div>
                        <button type="button" className="hms-dialog-close" onClick={() => setShowProfile(false)}
                            aria-label="Close profile">
                            <FaTimes />
                        </button>
                    </header>
                    <div className="hms-dialog-body">
                        {profileLoading && <div className="loading-state">Loading profile...</div>}
                        {profileError && <div className="error-alert" role="alert">{profileError}</div>}
                        <div className="navbar-profile-summary">
                            <FaUserCircle aria-hidden="true" />
                            <div>
                                <strong>{profileDetails.username || "—"}</strong>
                                <span>{displayRole}</span>
                            </div>
                        </div>
                        <dl className="navbar-profile-details">
                            <div>
                                <dt>Username</dt>
                                <dd>{profileDetails.username || "—"}</dd>
                            </div>
                            <div>
                                <dt>Role</dt>
                                <dd>{displayRole}</dd>
                            </div>
                            <div>
                                <dt>Email</dt>
                                <dd>{profileDetails.email || "Not provided"}</dd>
                            </div>
                        </dl>
                    </div>
                    <footer className="hms-dialog-footer">
                        <Link to="/change-password" className="btn btn-outline-secondary"
                            onClick={() => setShowProfile(false)}>
                            <FaKey className="me-2" /> Change Password
                        </Link>
                        <button type="button" className="btn btn-outline-secondary" onClick={handleLogout}>
                            <FaSignOutAlt className="me-2" /> Logout
                        </button>
                        <button type="button" className="btn btn-primary" onClick={() => setShowProfile(false)}>
                            Close
                        </button>
                    </footer>
                </section>
            </div>
        )}
        </>
    );
}

export default Navbar;