import { useEffect, useState } from "react";
import { getPatients, addPatient, updatePatient, deletePatient } from "../services/patientService";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaSearch, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";

const emptyPatient = {
    name: "",
    dateOfBirth: "",
    gender: "",
    phone: "",
    bloodGroup: "",
    email: "",
    address: ""
};

const getTodayDate = () => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${today.getFullYear()}-${month}-${day}`;
};

const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return "";
    const [year, month, day] = dateOfBirth.split("-").map(Number);
    const today = new Date();
    const birthdayPassed = today.getMonth() + 1 > month
        || (today.getMonth() + 1 === month && today.getDate() >= day);
    return today.getFullYear() - year - (birthdayPassed ? 0 : 1);
};

const formatDateOfBirth = (dateOfBirth) => {
    if (!dateOfBirth) return "—";
    const [year, month, day] = dateOfBirth.split("-");
    return year && month && day ? `${day}/${month}/${year}` : dateOfBirth;
};

const patientFieldOptions = {
    gender: ["Male", "Female", "Other"],
    bloodGroup: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
};

function Patients() {
    const [patients, setPatients] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(emptyPatient);

    const loadPatients = () => {
        setLoading(true);
        getPatients()
            .then(response => setPatients(response.data || []))
            .catch((requestError) => {
                setError(getApiErrorMessage(requestError, "Patients could not be loaded."));
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadPatients(); }, []);

    const openForm = (patient = null) => {
        setEditing(patient);
        setForm(patient ? {
            ...patient,
            phone: String(patient.phone || "").replace(/\D/g, "").slice(-10)
        } : emptyPatient);
        setShowForm(true);
        setError("");
        setSuccess("");
    };

    const savePatient = async (event) => {
        event.preventDefault();
        setError("");
        if (!form.dateOfBirth || form.dateOfBirth > getTodayDate()) {
            setError("Enter a valid date of birth that is not in the future.");
            return;
        }
        setSaving(true);
        try {
            const payload = {
                ...form,
                age: calculateAge(form.dateOfBirth),
                name: form.name.trim(),
                gender: form.gender.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                email: form.email.trim(),
                bloodGroup: form.bloodGroup.trim()
            };
            if (editing) {
                await updatePatient(editing.patientId, payload);
                setSuccess("Patient profile updated.");
            } else {
                await addPatient(payload);
                setSuccess(`Patient login created. Username: ${payload.name}. Default password: Patient@1234. The patient must change it at first sign-in.`);
            }
            setShowForm(false);
            loadPatients();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The patient could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const removePatient = async (patient) => {
        if (!window.confirm(`Delete ${patient.name}?`)) return;
        try {
            await deletePatient(patient.patientId);
            loadPatients();
        } catch {
            setError("The patient could not be deleted.");
        }
    };

    const filtered = patients.filter((patient) =>
        `${patient.name} ${patient.phone} ${patient.bloodGroup}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AppLayout title="Patients" subtitle="Manage patient profiles and contact records"
            actions={<button className="btn btn-primary" onClick={() => openForm()}><FaPlus className="me-2" />Add Patient</button>}>
            {error && <div className="error-alert">{error}</div>}
            {success && <div className="alert alert-success" role="status">{success}</div>}
            <div className="toolbar">
                <div className="search-box"><FaSearch /><input className="form-control" value={search}
                    onChange={(e) => setSearch(e.target.value)} placeholder="Search patients" /></div>
                <span className="text-secondary">{filtered.length} results</span>
            </div>
            {loading ? <div className="loading-state">Loading patients...</div> : (
                <DataTable
                    columns={[
                        { key: "patientId", label: "ID" },
                        { key: "name", label: "Name", render: (row) => <strong>{row.name}</strong> },
                        { key: "dateOfBirth", label: "DOB", render: (row) => formatDateOfBirth(row.dateOfBirth) },
                        { key: "age", label: "Age" },
                        { key: "gender", label: "Gender" },
                        { key: "phone", label: "Phone" },
                        { key: "bloodGroup", label: "Blood Group" },
                        { key: "actions", label: "Actions", render: (row) => (
                            <>
                                <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>
                                <button className="action-button danger" title="Delete" onClick={() => removePatient(row)}><FaTrash /></button>
                            </>
                        )}
                    ]}
                    rows={filtered} rowKey="patientId"
                    emptyMessage="No patients match your search."
                />
            )}

            {showForm && <FormDialog title={editing ? "Edit patient" : "Add a patient"}
                description="Fill in the patient's profile and contact information."
                onClose={() => setShowForm(false)} onSubmit={savePatient}
                submitLabel={editing ? "Save changes" : "Add patient"} submitting={saving} error={error}>
                <div className="form-grid">
                    {[
                        ["name", "Full name", "text"],
                        ["dateOfBirth", "Date of birth", "date"],
                        ["gender", "Gender", "select"],
                        ["phone", "Phone number", "tel"],
                        ["bloodGroup", "Blood group", "select"],
                        ["email", "Email address", "email"]
                    ].map(([key, label, type]) => (
                        <div className="form-field" key={key}>
                            <label className="form-label" htmlFor={`patient-${key}`}>
                                {label}<span className="text-danger" aria-hidden="true"> *</span>
                            </label>
                            {patientFieldOptions[key] ? (
                                <select id={`patient-${key}`} className="form-select" required value={form[key] ?? ""}
                                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
                                    <option value="">Select {label.toLowerCase()}</option>
                                    {form[key] && !patientFieldOptions[key].includes(form[key]) && (
                                        <option value={form[key]}>{form[key]}</option>
                                    )}
                                    {patientFieldOptions[key].map((option) => (
                                        <option value={option} key={option}>{option}</option>
                                    ))}
                                </select>
                            ) : (
                                <input id={`patient-${key}`} className="form-control" type={type} required
                                    min={type === "number" ? "0" : undefined}
                                    max={type === "number" ? "130" : type === "date" ? getTodayDate() : undefined}
                                    step={type === "number" ? "1" : undefined}
                                    maxLength={type === "tel" ? 10 : undefined}
                                    minLength={type === "tel" ? 10 : undefined}
                                    inputMode={type === "tel" ? "numeric" : undefined}
                                    pattern={type === "tel" ? "[0-9]{10}" : undefined}
                                    title={type === "tel" ? "Enter exactly 10 digits." : undefined}
                                    value={form[key] ?? ""}
                                    onChange={(e) => setForm({
                                        ...form,
                                        [key]: type === "tel"
                                            ? e.target.value.replace(/\D/g, "").slice(0, 10)
                                            : e.target.value
                                    })} />
                            )}
                        </div>
                    ))}
                    <div className="form-field">
                        <label className="form-label" htmlFor="patient-age">Age</label>
                        <input id="patient-age" className="form-control" type="number"
                            value={calculateAge(form.dateOfBirth)} readOnly />
                    </div>
                    <div className="form-field form-field-wide">
                        <label className="form-label" htmlFor="patient-address">
                            Address<span className="text-danger" aria-hidden="true"> *</span>
                        </label>
                        <textarea id="patient-address" className="form-control" rows="3" required
                            value={form.address ?? ""}
                            onChange={(e) => setForm({ ...form, address: e.target.value })} />
                    </div>
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Patients;
