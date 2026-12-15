import api from "./api";

const getTokenClaims = (token) => {
    if (!token) return {};

    try {
        const payload = token.split(".")[1];
        if (!payload) return {};
        const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(window.atob(normalizedPayload));
    } catch {
        return {};
    }
};

const getRoleValue = (user = {}) => {
    const role = user.role || user.userRole || user.roles?.[0] || user.authorities?.[0] || user.authority;
    const roleName = typeof role === "object" ? role.authority || role.name : role;
    return typeof roleName === "string" ? roleName.replace(/^ROLE_/i, "").toLowerCase() : "";
};

export const getAuthenticatedUser = () => {
    let storedUser = {};
    try {
        storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
        storedUser = {};
    }

    const claims = getTokenClaims(localStorage.getItem("token"));
    const user = { ...claims, ...storedUser };
    const role = getRoleValue(user) || getRoleValue(claims);
    const patientId = user.patientId ?? user.patient?.patientId ?? claims.patientId ?? claims.patient?.patientId;
    const passwordChangeRequired = Boolean(
        claims.passwordChangeRequired ?? user.passwordChangeRequired ?? false
    );

    return { ...user, role, patientId, passwordChangeRequired };
};

export const getLoginUser = (responseData) => {
    const claims = getTokenClaims(responseData?.token);
    const responseUser = responseData?.user || {};
    const role = getRoleValue(responseUser) || getRoleValue(responseData) || getRoleValue(claims);
    const patientId = responseUser.patientId
        ?? responseUser.patient?.patientId
        ?? responseData?.patientId
        ?? claims.patientId
        ?? claims.patient?.patientId;
    const passwordChangeRequired = Boolean(
        responseData?.passwordChangeRequired || claims.passwordChangeRequired
    );

    return { role, patientId, passwordChangeRequired };
};

export const isPatientRole = (role) => role === "patient";
export const isReceptionistRole = (role) => role === "receptionist";
export const canAccessModule = (role, path) => roleModules[role]?.includes(path) || false;
export const getHomePathForRole = (role) => roleModules[role]?.[0] || "/";

export const roleModules = {
    admin: ["/dashboard", "/departments", "/doctors", "/patients", "/appointments", "/prescriptions", "/prescription-details", "/lab", "/billings", "/medical-records", "/users"],
    receptionist: ["/appointments", "/patients"],
    doctor: ["/appointments", "/patients", "/prescriptions", "/prescription-details", "/lab", "/medical-records"],
    patient: ["/appointments", "/prescriptions", "/prescription-details", "/lab", "/billings", "/medical-records"],
    billing: ["/billings", "/patients"],
    lab_assistant: ["/lab", "/patients"]
};

export const getAvailableRoles = () => api.get("/auth/roles");
export const getMyProfile = () => api.get("/auth/profile");
export const changePassword = (currentPassword, newPassword) =>
    api.post("/auth/change-password", { currentPassword, newPassword });


