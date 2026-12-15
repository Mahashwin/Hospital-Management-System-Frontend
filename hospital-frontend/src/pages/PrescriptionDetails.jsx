import { useCallback, useEffect, useState } from "react";
import {
    getPrescriptionDetails,
    getMyPrescriptionDetails,
    addPrescriptionDetail,
    updatePrescriptionDetail,
    deletePrescriptionDetail
} from "../services/prescriptionDetailService";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaSearch, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getPrescriptions } from "../services/prescriptionService";
import { getAuthenticatedUser } from "../services/authServices";
import { Link } from "react-router-dom";

const emptyDetail = { medicineName: "", dosage: "", days: "", remarks: "", prescriptionId: "" };
const mealRemarks = ["Before Meal", "After Meal"];

function PrescriptionDetails() {
    const isPatient = getAuthenticatedUser().role === "patient";
    const [details, setDetails] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(emptyDetail);

    const loadDetails = useCallback(() => {
        setLoading(true);
        (isPatient ? getMyPrescriptionDetails() : getPrescriptionDetails())
            .then(response => setDetails(response.data || []))
            .catch(() => setError("Prescription details could not be loaded."))
            .finally(() => setLoading(false));
    }, [isPatient]);

    useEffect(() => {
        loadDetails();
        if (!isPatient) {
            getPrescriptions()
                .then((response) => setPrescriptions(response.data || []))
                .catch((requestError) => setError(getApiErrorMessage(requestError, "Prescriptions could not be loaded.")));
        }
    }, [isPatient, loadDetails]);

    const openForm = (detail = null) => {
        setEditing(detail);
        setForm(detail ? { ...detail, prescriptionId: detail.prescription?.prescriptionId ?? "" } : { ...emptyDetail });
        setError("");
        setShowForm(true);
    };

    const saveDetail = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            const payload = {
                medicineName: form.medicineName.trim(),
                dosage: form.dosage.trim(),
                days: Number(form.days),
                remarks: form.remarks.trim(),
                prescription: { prescriptionId: Number(form.prescriptionId) }
            };
            if (editing) await updatePrescriptionDetail(editing.prescriptionDetailId, payload);
            else await addPrescriptionDetail(payload);
            setShowForm(false);
            loadDetails();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The prescription detail could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const removeDetail = async (detail) => {
        if (!window.confirm(`Delete ${detail.medicineName}?`)) return;
        try {
            await deletePrescriptionDetail(detail.prescriptionDetailId);
            loadDetails();
        } catch {
            setError("The prescription detail could not be deleted.");
        }
    };

    const filtered = details.filter((row) =>
        `${row.medicineName} ${row.remarks}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AppLayout title={isPatient ? "Prescribed Medicines" : "Prescription Details"}
            subtitle={isPatient ? "Review your prescribed medicines and dosage" : "Review prescribed medicines and dosage"}
            actions={!isPatient && <button className="btn btn-primary" onClick={() => openForm()}><FaPlus className="me-2" />Add Medicine</button>}>
            {error && <div className="error-alert">{error}</div>}
            <div className="toolbar"><div className="search-box"><FaSearch /><input className="form-control" value={search}
                onChange={(e) => setSearch(e.target.value)} placeholder="Search medicine or remarks" /></div></div>
            {loading ? <div className="loading-state">Loading prescription details...</div> :
                <DataTable columns={[
                    { key: "prescriptionDetailId", label: "ID" },
                    { key: "medicineName", label: "Medicine", render: (row) => <strong>{row.medicineName}</strong> },
                    { key: "prescription", label: "Prescription", render: (row) => row.prescription?.prescriptionId
                        ? <Link className="record-link" to="/prescriptions">#{row.prescription.prescriptionId}</Link> : "—" },
                    { key: "dosage", label: "Dosage" },
                    { key: "days", label: "Days" },
                    { key: "remarks", label: "Remarks" },
                    ...(!isPatient ? [{ key: "actions", label: "Actions", render: (row) => (
                        <>
                            <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>
                            <button className="action-button danger" title="Delete" onClick={() => removeDetail(row)}><FaTrash /></button>
                        </>
                    ) }] : [])
                ]} rows={filtered} rowKey="prescriptionDetailId" />}
            {showForm && !isPatient && <FormDialog title={editing ? "Edit medicine details" : "Add medicine details"}
                description="Enter the medication, dosage, and duration."
                onClose={() => setShowForm(false)} onSubmit={saveDetail}
                submitLabel={editing ? "Save changes" : "Add medicine"} submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field"><label className="form-label" htmlFor="medicine-name">Medicine name</label>
                        <input id="medicine-name" className="form-control" required value={form.medicineName}
                            onChange={(e) => setForm({ ...form, medicineName: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="medicine-dosage">Dosage</label>
                        <input id="medicine-dosage" className="form-control" required value={form.dosage}
                            onChange={(e) => setForm({ ...form, dosage: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="medicine-days">Duration (days)</label>
                        <input id="medicine-days" type="number" min="1" step="1" required className="form-control" value={form.days}
                            onChange={(e) => setForm({ ...form, days: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="medicine-remarks">Remarks</label>
                        <select id="medicine-remarks" className="form-select" value={form.remarks}
                            onChange={(e) => setForm({ ...form, remarks: e.target.value })}>
                            <option value="">Select meal timing</option>
                            {form.remarks && !mealRemarks.includes(form.remarks) && (
                                <option value={form.remarks}>{form.remarks}</option>
                            )}
                            {mealRemarks.map((remark) => <option key={remark} value={remark}>{remark}</option>)}
                        </select></div>
                    <div className="form-field form-field-wide"><label className="form-label" htmlFor="medicine-prescription">Prescription</label>
                        <select id="medicine-prescription" className="form-select" required value={form.prescriptionId}
                            onChange={(e) => setForm({ ...form, prescriptionId: e.target.value })}>
                            <option value="">Select a prescription</option>
                            {prescriptions.map((prescription) => <option key={prescription.prescriptionId} value={prescription.prescriptionId}>
                                #{prescription.prescriptionId} · {prescription.prescriptionDate}
                            </option>)}
                        </select></div>
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default PrescriptionDetails;
