import { useEffect, useState } from "react";
import { getDoctors, addDoctor, updateDoctor, deleteDoctor } from "../services/doctorService";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaSearch, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getDepartments } from "../services/departmentService";
import { Link } from "react-router-dom";

const emptyDoctor = { name: "", experience: "", phone: "", email: "", departmentId: "" };

function Doctors() {
    const [doctors, setDoctors] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(emptyDoctor);

    const loadDoctors = () => {
        setLoading(true);
        getDoctors()
            .then(response => setDoctors(response.data || []))
            .catch(() => setError("Doctors could not be loaded."))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadDoctors();
        getDepartments()
            .then((response) => setDepartments(response.data || []))
            .catch((requestError) => setError(getApiErrorMessage(requestError, "Departments could not be loaded.")));
    }, []);

    const openForm = (doctor = null) => {
        setEditing(doctor);
        setForm(doctor ? {
            ...doctor,
            phone: String(doctor.phone || "").replace(/\D/g, "").slice(-10),
            departmentId: doctor.department?.deptId ?? doctor.departmentId ?? ""
        } : emptyDoctor);
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    const saveDoctor = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            const { departmentId, ...doctorFields } = form;
            const payload = {
                ...doctorFields,
                name: doctorFields.name.trim(),
                specialization: departments.find((department) =>
                    String(department.deptId) === String(departmentId)
                )?.deptName || "",
                experience: Number(doctorFields.experience),
                phone: doctorFields.phone.trim(),
                email: doctorFields.email.trim(),
                department: departmentId ? { deptId: Number(departmentId) } : null
            };
            if (editing) {
                const response = await updateDoctor(editing.doctorId, payload);
                setSuccess(response.data?.loginProvisioned === true
                    ? `Doctor login created. Username: ${payload.name}. Default password: Doctor@1234. The doctor must change it at first sign-in.`
                    : "Doctor profile updated.");
            } else {
                const response = await addDoctor(payload);
                if (response.data?.loginProvisioned !== true) {
                    setError("Doctor profile saved, but the backend did not confirm login creation. Rebuild and restart the backend before provisioning the login.");
                } else {
                    setSuccess(`Doctor login created. Username: ${payload.name}. Default password: Doctor@1234. The doctor must change it at first sign-in.`);
                }
            }
            setShowForm(false);
            loadDoctors();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The doctor could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const removeDoctor = async (doctor) => {
        if (!window.confirm(`Delete Dr. ${doctor.name}?`)) return;
        try {
            await deleteDoctor(doctor.doctorId);
            loadDoctors();
        } catch {
            setError("The doctor could not be deleted.");
        }
    };

    const filtered = doctors.filter((doctor) =>
        `${doctor.name} ${doctor.department?.deptName || ""}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AppLayout title="Doctors" subtitle="Manage the hospital medical team"
            actions={<button className="btn btn-primary" onClick={() => openForm()}><FaPlus className="me-2" />Add Doctor</button>}>
            {error && <div className="error-alert">{error}</div>}
            {success && <div className="alert alert-success" role="status">{success}</div>}
            <div className="toolbar">
                <div className="search-box"><FaSearch /><input className="form-control" value={search}
                    onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or department" /></div>
                <span className="text-secondary">{filtered.length} doctors</span>
            </div>
            {loading ? <div className="loading-state">Loading doctors...</div> : (
                <DataTable columns={[
                    { key: "doctorId", label: "ID" },
                    { key: "name", label: "Doctor", render: (row) => <strong>{row.name}</strong> },
                    { key: "department", label: "Department", render: (row) => row.department?.deptName
                        ? <Link className="record-link" to="/departments">{row.department.deptName}</Link> : "—" },
                    { key: "experience", label: "Experience", render: (row) => `${row.experience ?? "-"} years` },
                    { key: "actions", label: "Actions", render: (row) => (
                        <>
                            <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>
                            <button className="action-button danger" title="Delete" onClick={() => removeDoctor(row)}><FaTrash /></button>
                        </>
                    )}
                ]} rows={filtered} rowKey="doctorId" />
            )}
            {showForm && <FormDialog title={editing ? "Edit doctor" : "Add a doctor"}
                description={editing ? "Update the doctor's professional details." : "Adding a doctor also creates a login using their name and a temporary default password."}
                onClose={() => setShowForm(false)} onSubmit={saveDoctor}
                submitLabel={editing ? "Save changes" : "Add doctor"} submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field"><label className="form-label" htmlFor="doctor-name">Full name<span className="text-danger" aria-hidden="true"> *</span></label>
                        <input id="doctor-name" className="form-control" required value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="doctor-experience">Experience (years)<span className="text-danger" aria-hidden="true"> *</span></label>
                        <input id="doctor-experience" type="number" min="0" step="1" className="form-control" required value={form.experience}
                            onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="doctor-phone">Phone<span className="text-danger" aria-hidden="true"> *</span></label>
                        <input id="doctor-phone" type="tel" maxLength="10" minLength="10" inputMode="numeric"
                            pattern="[0-9]{10}" title="Enter exactly 10 digits."
                            className="form-control" required value={form.phone}
                            onChange={(e) => setForm({
                                ...form,
                                phone: e.target.value.replace(/\D/g, "").slice(0, 10)
                            })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="doctor-email">Email<span className="text-danger" aria-hidden="true"> *</span></label>
                        <input id="doctor-email" type="email" className="form-control" required value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                    <div className="form-field form-field-wide"><label className="form-label" htmlFor="doctor-department">Department<span className="text-danger" aria-hidden="true"> *</span></label>
                        <select id="doctor-department" className="form-select" required value={form.departmentId}
                            onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                            <option value="">Select a department</option>
                            {departments.map((department) => (
                                <option key={department.deptId} value={department.deptId}>{department.deptName}</option>
                            ))}
                        </select></div>
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Doctors;
