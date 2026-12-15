import { useCallback, useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaPlus } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getAvailableRoles } from "../services/authServices";
import { getPatients } from "../services/patientService";
import { createUser, getUsers } from "../services/userService";

const emptyForm = { username: "", password: "", email: "", role: "", patientId: "" };

function Users() {
    const [users, setUsers] = useState([]);
    const [patients, setPatients] = useState([]);
    const [roles, setRoles] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadData = useCallback(() => {
        setLoading(true);
        Promise.all([getUsers(), getPatients(), getAvailableRoles()])
            .then(([userResponse, patientResponse, roleResponse]) => {
                setUsers(userResponse.data || []);
                setPatients(patientResponse.data || []);
                setRoles((roleResponse.data || []).filter((role) => role !== "PATIENT" && role !== "DOCTOR"));
            })
            .catch((requestError) => setError(getApiErrorMessage(requestError, "User accounts could not be loaded.")))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const saveUser = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            await createUser({
                username: form.username.trim(),
                password: form.password,
                email: form.email.trim(),
                role: form.role,
                patientId: form.role === "PATIENT" ? Number(form.patientId) : null
            });
            setShowForm(false);
            setForm(emptyForm);
            loadData();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The user account could not be created."));
        } finally {
            setSaving(false);
        }
    };

    const patientName = (patientId) => patients.find((patient) =>
        Number(patient.patientId) === Number(patientId))?.name || "—";

    return (
        <AppLayout title="User Accounts" subtitle="Create login accounts and assign roles"
            actions={<button className="btn btn-primary" onClick={() => {
                setError("");
                setForm(emptyForm);
                setShowForm(true);
            }}><FaPlus className="me-2" />Create User</button>}>
            {error && <div className="error-alert" role="alert">{error}</div>}
            {loading ? <div className="loading-state">Loading user accounts...</div> : (
                <DataTable
                    columns={[
                        { key: "username", label: "Username", render: (user) => <strong>{user.username}</strong> },
                        { key: "email", label: "Email" },
                        { key: "role", label: "Role", render: (user) => user.role },
                        { key: "patient", label: "Linked patient", render: (user) => user.patientId ? patientName(user.patientId) : "—" }
                    ]}
                    rows={users}
                    rowKey="userId"
                    emptyMessage="No user accounts found."
                />
            )}
            {showForm && <FormDialog title="Create user account"
                description="Set the login credentials and assign the account role."
                onClose={() => setShowForm(false)} onSubmit={saveUser}
                submitLabel="Create account" submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label" htmlFor="user-username">Username</label>
                        <input id="user-username" className="form-control" autoComplete="off" required
                            value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="user-email">Email</label>
                        <input id="user-email" type="email" className="form-control" required
                            value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="user-password">Temporary password</label>
                        <input id="user-password" type="password" className="form-control" autoComplete="new-password"
                            minLength="8" required value={form.password}
                            onChange={(event) => setForm({ ...form, password: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="user-role">Role</label>
                        <select id="user-role" className="form-select" required value={form.role}
                            onChange={(event) => setForm({ ...form, role: event.target.value, patientId: "" })}>
                            <option value="">Select a role</option>
                            {roles.map((role) => <option value={role} key={role}>{role}</option>)}
                        </select>
                    </div>
                    {form.role === "PATIENT" && <div className="form-field form-field-wide">
                        <label className="form-label" htmlFor="user-patient">Patient profile</label>
                        <select id="user-patient" className="form-select" required value={form.patientId}
                            onChange={(event) => setForm({ ...form, patientId: event.target.value })}>
                            <option value="">Select a patient profile</option>
                            {patients.map((patient) => <option value={patient.patientId} key={patient.patientId}>
                                {patient.name} (#{patient.patientId})
                            </option>)}
                        </select>
                    </div>}
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Users;
