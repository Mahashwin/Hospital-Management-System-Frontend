import { useCallback, useEffect, useState } from "react";
import {
    getMedicalRecords,
    getMyMedicalRecords,
    addMedicalRecord,
    updateMedicalRecord,
    deleteMedicalRecord
} from "../services/medicalRecordService";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaSearch, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getPatients } from "../services/patientService";
import { getAuthenticatedUser } from "../services/authServices";
import { Link, useLocation, useNavigate } from "react-router-dom";

const emptyRecord = { diagnosis: "", treatment: "", createdDate: "", patientId: "" };

function MedicalRecords() {
    const isPatient = getAuthenticatedUser().role === "patient";
    const location = useLocation();
    const navigate = useNavigate();
    const [records, setRecords] = useState([]);
    const [patients, setPatients] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [redirectAfterRecordCreation, setRedirectAfterRecordCreation] = useState(false);
    const [form, setForm] = useState(emptyRecord);

    const loadRecords = useCallback(() => {
        setLoading(true);
        (isPatient ? getMyMedicalRecords() : getMedicalRecords())
            .then(response => setRecords(response.data || []))
            .catch(() => setError("Medical records could not be loaded."))
            .finally(() => setLoading(false));
    }, [isPatient]);

    useEffect(() => {
        loadRecords();
        if (!isPatient) {
            getPatients()
                .then((response) => setPatients(response.data || []))
                .catch((requestError) => setError(getApiErrorMessage(requestError, "Patients could not be loaded.")));
        }
    }, [isPatient, loadRecords]);

    useEffect(() => {
        if (!location.state?.createMedicalRecord) return;
        setEditing(null);
        setRedirectAfterRecordCreation(true);
        setForm({
            ...emptyRecord,
            patientId: location.state.patientId ? String(location.state.patientId) : "",
            createdDate: location.state.createdDate || ""
        });
        setShowForm(true);
        navigate("/medical-records", { replace: true, state: null });
    }, [location.state, navigate]);

    const openForm = (record = null) => {
        setEditing(record);
        setRedirectAfterRecordCreation(false);
        setForm(record ? { ...record, patientId: record.patient?.patientId ?? "" } : { ...emptyRecord });
        setError("");
        setShowForm(true);
    };

    const saveRecord = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            const payload = {
                diagnosis: form.diagnosis.trim(),
                treatment: form.treatment.trim(),
                createdDate: form.createdDate.trim(),
                patient: { patientId: Number(form.patientId) }
            };
            if (editing) await updateMedicalRecord(editing.recordId, payload);
            else await addMedicalRecord(payload);
            setShowForm(false);
            if (!editing && redirectAfterRecordCreation) {
                setRedirectAfterRecordCreation(false);
                navigate("/prescriptions");
            } else {
                loadRecords();
            }
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The medical record could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const removeRecord = async (record) => {
        if (!window.confirm("Delete this medical record?")) return;
        try {
            await deleteMedicalRecord(record.recordId);
            loadRecords();
        } catch {
            setError("The medical record could not be deleted.");
        }
    };

    const filtered = records.filter((row) =>
        `${row.diagnosis} ${row.treatment}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AppLayout title={isPatient ? "My Medical Records" : "Medical Records"}
            subtitle={isPatient ? "Review your diagnoses and treatment history" : "Review diagnoses and treatment histories"}
            actions={!isPatient && <button className="btn btn-primary" onClick={() => openForm()}><FaPlus className="me-2" />Add Record</button>}>
            {error && <div className="error-alert">{error}</div>}
            <div className="toolbar"><div className="search-box"><FaSearch /><input className="form-control" value={search}
                onChange={(e) => setSearch(e.target.value)} placeholder="Search diagnoses or treatments" /></div></div>
            {loading ? <div className="loading-state">Loading medical records...</div> :
                <DataTable columns={[
                    { key: "recordId", label: "Record ID" },
                    { key: "diagnosis", label: "Diagnosis", render: (row) => <strong>{row.diagnosis}</strong> },
                    { key: "patient", label: "Patient", render: (row) => row.patient?.name
                        ? (isPatient ? row.patient.name : <Link className="record-link" to="/patients">{row.patient.name}</Link>) : "—" },
                    { key: "treatment", label: "Treatment" },
                    { key: "createdDate", label: "Created Date" },
                    ...(!isPatient ? [{ key: "actions", label: "Actions", render: (row) => (
                        <>
                            <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>
                            <button className="action-button danger" title="Delete" onClick={() => removeRecord(row)}><FaTrash /></button>
                        </>
                    ) }] : [])
                ]} rows={filtered} rowKey="recordId" />}
            {showForm && !isPatient && <FormDialog title={editing ? "Edit medical record" : "Add a medical record"}
                description="Document the diagnosis and treatment details."
                onClose={() => setShowForm(false)} onSubmit={saveRecord}
                submitLabel={editing ? "Save changes" : "Add record"} submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field form-field-wide"><label className="form-label" htmlFor="record-diagnosis">Diagnosis</label>
                        <input id="record-diagnosis" className="form-control" required value={form.diagnosis}
                            onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} /></div>
                    <div className="form-field form-field-wide"><label className="form-label" htmlFor="record-treatment">Treatment</label>
                        <textarea id="record-treatment" className="form-control" required rows="4" value={form.treatment}
                            onChange={(e) => setForm({ ...form, treatment: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="record-patient">Patient</label>
                        <select id="record-patient" className="form-select" required value={form.patientId}
                            onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                            <option value="">Select a patient</option>
                            {patients.map((patient) => <option key={patient.patientId} value={patient.patientId}>{patient.name}</option>)}
                        </select></div>
                    <div className="form-field"><label className="form-label" htmlFor="record-date">Created date</label>
                        <input id="record-date" type="date" required className="form-control" value={form.createdDate || ""}
                            onChange={(e) => setForm({ ...form, createdDate: e.target.value })} /></div>
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default MedicalRecords;
