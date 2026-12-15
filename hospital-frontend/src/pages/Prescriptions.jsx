import { useCallback, useEffect, useState } from "react";
import {
    getPrescriptions,
    getMyPrescriptions,
    addPrescriptionWithMedicines,
    updatePrescriptionWithMedicines,
    deletePrescription
} from "../services/prescriptionService";
import { getPrescriptionDetails, getMyPrescriptionDetails } from "../services/prescriptionDetailService";
import { getMedicines } from "../services/medicineService";
import { getAppointments, getMyAppointments } from "../services/appointmentService";
import { getAuthenticatedUser } from "../services/authServices";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaSearch, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { Link } from "react-router-dom";

const emptyMedicine = () => ({ medicineId: "", tabletsPerDay: "", dosage: "", days: "", remarks: "" });
const emptyForm = () => ({ prescriptionDate: "", appointmentId: "", medicines: [emptyMedicine()] });

const getDosageParts = (dosage) => {
    if (!dosage) return ["", "", "", ""];
    const parts = dosage.split("-");
    return parts.length === 4 && parts.every((part) =>
        !part.trim() || /^\d+$/.test(part.trim())
    ) ? parts : null;
};

const getDosageTotal = (dosage) => {
    const parts = getDosageParts(dosage);
    return parts?.reduce((total, part) => total + Number(part || 0), 0) ?? null;
};

const mealRemarks = ["Before Meal", "After Meal"];

function Prescriptions() {
    const currentUser = getAuthenticatedUser();
    const isDoctor = currentUser.role === "doctor";
    const isPatient = currentUser.role === "patient";
    const [prescriptions, setPrescriptions] = useState([]);
    const [details, setDetails] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(emptyForm);

    const loadPrescriptionData = useCallback(async () => {
        setLoading(true);
        try {
            const requests = [
                isPatient ? getMyPrescriptions() : getPrescriptions(),
                isPatient ? getMyPrescriptionDetails() : getPrescriptionDetails()
            ];
            if (!isPatient) requests.push(getMedicines());
            const [prescriptionResponse, detailResponse, medicineResponse] = await Promise.all(requests);
            setPrescriptions(prescriptionResponse.data || []);
            setDetails(detailResponse.data || []);
            setMedicines(medicineResponse?.data || []);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Prescription data could not be loaded."));
        } finally {
            setLoading(false);
        }
    }, [isPatient]);

    useEffect(() => {
        loadPrescriptionData();
        if (!isPatient) {
            (isDoctor ? getMyAppointments() : getAppointments())
                .then((response) => setAppointments(response.data || []))
                .catch((requestError) => setError(getApiErrorMessage(requestError, "Appointments could not be loaded.")));
        }
    }, [isDoctor, isPatient, loadPrescriptionData]);

    const openForm = (prescription = null) => {
        setEditing(prescription);
        const prescriptionMedicines = prescription
            ? details.filter((detail) =>
                Number(detail.prescription?.prescriptionId) === Number(prescription.prescriptionId))
            : [];
        setForm(prescription ? {
            prescriptionDate: prescription.prescriptionDate || "",
            appointmentId: prescription.appointment?.appointmentId ?? "",
            medicines: prescriptionMedicines.length
            ? prescriptionMedicines.map((detail) => ({
                medicineId: detail.medicine?.medicineId
                    ?? medicines.find((medicine) =>
                        medicine.name.toLowerCase() === detail.medicineName?.toLowerCase())?.medicineId
                    ?? "",
                tabletsPerDay: detail.tabletsPerDay ?? "",
                dosage: detail.dosage || "",
                days: detail.days ?? "",
                remarks: detail.remarks || ""
            }))
                : [emptyMedicine()]
        } : emptyForm());
        setError("");
        setShowForm(true);
    };

    const updateMedicine = (index, field, value) => {
        setForm((currentForm) => ({
            ...currentForm,
            medicines: currentForm.medicines.map((medicine, medicineIndex) =>
                medicineIndex === index ? { ...medicine, [field]: value } : medicine)
        }));
    };

    const updateDosagePart = (index, partIndex, value) => {
        setForm((currentForm) => ({
            ...currentForm,
            medicines: currentForm.medicines.map((medicine, medicineIndex) => {
                if (medicineIndex !== index) return medicine;
                const parts = getDosageParts(medicine.dosage) || ["", "", "", ""];
                parts[partIndex] = value;
                const dosage = parts.join("-");
                const total = parts.reduce((sum, part) => sum + Number(part || 0), 0);
                return {
                    ...medicine,
                    dosage,
                    tabletsPerDay: parts.every((part) => !part) ? "" : String(total)
                };
            })
        }));
    };

    const savePrescription = async (event) => {
        event.preventDefault();
        setError("");
        const hasEmptyDosageTotal = form.medicines.some((medicine) => {
            const total = getDosageTotal(medicine.dosage);
            return total !== null && total < 1;
        });
        if (hasEmptyDosageTotal) {
            setError("Enter at least one tablet across the four dosage boxes.");
            return;
        }
        setSaving(true);
        try {
            const payload = {
                prescriptionDate: form.prescriptionDate.trim(),
                appointmentId: Number(form.appointmentId),
                medicines: form.medicines.map((medicine) => ({
                    medicineId: Number(medicine.medicineId),
                    tabletsPerDay: getDosageTotal(medicine.dosage) ?? Number(medicine.tabletsPerDay),
                    dosage: medicine.dosage.trim(),
                    days: Number(medicine.days),
                    remarks: medicine.remarks.trim()
                }))
            };
            if (editing) await updatePrescriptionWithMedicines(editing.prescriptionId, payload);
            else await addPrescriptionWithMedicines(payload);
            setShowForm(false);
            setEditing(null);
            await loadPrescriptionData();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The prescription could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const removePrescription = async (prescription) => {
        if (!window.confirm("Delete this prescription?")) return;
        try {
            await deletePrescription(prescription.prescriptionId);
            await loadPrescriptionData();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The prescription could not be deleted."));
        }
    };

    const availableAppointments = appointments.filter((appointment) =>
        !prescriptions.some((prescription) =>
            Number(prescription.appointment?.appointmentId) === Number(appointment.appointmentId) &&
            prescription.prescriptionId !== editing?.prescriptionId
        )
    );
    const selectedAppointment = appointments.find((appointment) =>
        Number(appointment.appointmentId) === Number(form.appointmentId)
    );

    const filteredPrescriptions = prescriptions.filter((prescription) => {
        const medicineNames = details
            .filter((detail) => Number(detail.prescription?.prescriptionId) === Number(prescription.prescriptionId))
            .map((detail) => detail.medicineName)
            .join(" ");
        return `${prescription.prescriptionId} ${prescription.prescriptionDate} ${prescription.appointment?.patient?.name || ""} ${medicineNames}`
            .toLowerCase()
            .includes(search.toLowerCase());
    });

    return (
        <AppLayout title={isPatient ? "My Prescriptions" : "Prescriptions"}
            subtitle={isPatient ? "Review prescriptions and medicines issued for you" : "Issue prescriptions and their medicines in one form"}
            actions={!isPatient && <button className="btn btn-primary" onClick={() => openForm()}>
                <FaPlus className="me-2" />Add Prescription
            </button>}>
            {error && <div className="error-alert" role="alert">{error}</div>}
            <div className="toolbar">
                <div className="search-box">
                    <FaSearch />
                    <input className="form-control" value={search}
                        onChange={(event) => setSearch(event.target.value)} placeholder="Search patients, prescriptions, or medicines" />
                </div>
            </div>
            {loading ? <div className="loading-state">Loading prescriptions...</div> : (
                <DataTable columns={[
                    { key: "prescriptionId", label: "Prescription ID" },
                    { key: "patient", label: "Patient", render: (row) => row.appointment?.patient?.name
                        ? (isPatient ? row.appointment.patient.name
                            : <Link className="record-link" to="/patients">{row.appointment.patient.name}</Link>) : "—" },
                    { key: "appointment", label: "Appointment", render: (row) => row.appointment?.appointmentId
                        ? <Link className="record-link" to="/appointments">
                            #{row.appointment.tokenNo ?? row.appointment.appointmentId}
                        </Link> : "—" },
                    { key: "medicines", label: "Medicines", render: (row) => {
                        const prescriptionMedicines = details.filter((detail) =>
                            Number(detail.prescription?.prescriptionId) === Number(row.prescriptionId));
                        return prescriptionMedicines.length
                            ? prescriptionMedicines.map((detail) => detail.medicineName).join(", ")
                            : "—";
                    } },
                    { key: "prescriptionDate", label: "Prescription Date", render: (row) => <strong>{row.prescriptionDate}</strong> },
                    ...(!isPatient ? [{ key: "actions", label: "Actions", render: (row) => (
                        <>
                            <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>
                            <button className="action-button danger" title="Delete" onClick={() => removePrescription(row)}><FaTrash /></button>
                        </>
                    ) }] : [])
                ]} rows={filteredPrescriptions} rowKey="prescriptionId" />
            )}
            {showForm && !isPatient && <FormDialog title={editing ? "Edit prescription" : "Add a prescription"}
                description="Choose an appointment and enter one or more medicines, dosages, and durations."
                onClose={() => setShowForm(false)} onSubmit={savePrescription}
                submitLabel={editing ? "Save prescription" : "Create prescription"} submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label" htmlFor="prescription-date">Prescription date</label>
                        <input id="prescription-date" type="date" required className="form-control"
                            value={form.prescriptionDate}
                            onChange={(event) => setForm({ ...form, prescriptionDate: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="prescription-appointment">Appointment</label>
                        <select id="prescription-appointment" className="form-select" required value={form.appointmentId}
                            onChange={(event) => setForm({ ...form, appointmentId: event.target.value })}>
                            <option value="">{availableAppointments.length ? "Select an appointment" : "No appointments available"}</option>
                            {availableAppointments.map((appointment) => (
                                <option key={appointment.appointmentId} value={appointment.appointmentId}>
                                    #{appointment.tokenNo ?? appointment.appointmentId} · {appointment.appointmentDate} {appointment.appointmentTime}
                                    {appointment.patient?.name ? ` · ${appointment.patient.name}` : ""}
                                </option>
                            ))}
                        </select>
                        {availableAppointments.length === 0 && !editing && (
                            <small className="text-secondary">
                                {appointments.length
                                    ? "All appointments already have prescriptions. Edit an existing prescription to add or update medicines."
                                    : "Create an appointment first to add a prescription."}
                            </small>
                        )}
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="prescription-patient">Patient</label>
                        <input id="prescription-patient" className="form-control"
                            value={selectedAppointment?.patient?.name || ""}
                            placeholder="Select an appointment to see the patient"
                            disabled readOnly />
                    </div>
                    <div className="form-field form-field-wide">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <h3 className="h6 mb-0">Medicines</h3>
                            <button type="button" className="btn btn-outline-primary btn-sm"
                                onClick={() => setForm((currentForm) => ({
                                    ...currentForm,
                                    medicines: [...currentForm.medicines, emptyMedicine()]
                                }))}>
                                <FaPlus className="me-2" />Add medicine
                            </button>
                        </div>
                        {form.medicines.map((medicine, index) => (
                            <div className="border rounded p-3 mb-3" key={index}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <strong>Medicine {index + 1}</strong>
                                    {form.medicines.length > 1 && <button type="button" className="action-button danger"
                                        title={`Remove medicine ${index + 1}`}
                                        onClick={() => setForm((currentForm) => ({
                                            ...currentForm,
                                            medicines: currentForm.medicines.filter((_, medicineIndex) => medicineIndex !== index)
                                        }))}>
                                        <FaTrash />
                                    </button>}
                                </div>
                                <div className="form-grid">
                                    <div className="form-field">
                                        <label className="form-label" htmlFor={`medicine-name-${index}`}>Medicine</label>
                                        <select id={`medicine-name-${index}`} className="form-select" required
                                            value={medicine.medicineId}
                                            onChange={(event) => updateMedicine(index, "medicineId", event.target.value)}>
                                            <option value="">Select a medicine</option>
                                            {medicines.map((catalogMedicine) => (
                                                <option key={catalogMedicine.medicineId} value={catalogMedicine.medicineId}>
                                                    {catalogMedicine.name} · ₹{Number(catalogMedicine.pricePerTablet).toFixed(2)}/tablet
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label className="form-label" htmlFor={`tablets-per-day-${index}`}>Tablets per day</label>
                                        <input id={`tablets-per-day-${index}`} type="number" min="1" step="1"
                                            className="form-control" required value={medicine.tabletsPerDay}
                                            readOnly={getDosageParts(medicine.dosage) !== null}
                                            onChange={(event) => updateMedicine(index, "tabletsPerDay", event.target.value)} />
                                        {getDosageParts(medicine.dosage) !== null && (
                                            <small className="text-secondary">Calculated from the dosage boxes.</small>
                                        )}
                                    </div>
                                    <div className="form-field">
                                        <label className="form-label" htmlFor={`medicine-dosage-${index}-0`}>Dosage (e.g. 1-1-1-1)</label>
                                        {getDosageParts(medicine.dosage) ? (
                                            <div className="d-flex align-items-center gap-1" role="group"
                                                aria-label={`Dosage for medicine ${index + 1}`}>
                                                {getDosageParts(medicine.dosage).map((part, partIndex) => (
                                                    <span className="d-flex align-items-center gap-1" key={partIndex}>
                                                        {partIndex > 0 && <span aria-hidden="true">-</span>}
                                                        <input id={`medicine-dosage-${index}-${partIndex}`}
                                                            type="number" min="0" step="1" className="form-control text-center"
                                                            style={{ width: "2.5rem", paddingLeft: "0.25rem", paddingRight: "0.25rem" }}
                                                            required placeholder="1" value={part}
                                                            aria-label={`Dosage part ${partIndex + 1} for medicine ${index + 1}`}
                                                            onChange={(event) => updateDosagePart(index, partIndex, event.target.value)} />
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <input id={`medicine-dosage-${index}-0`} className="form-control" required
                                                placeholder="e.g. 1-1-1-1" value={medicine.dosage}
                                                onChange={(event) => updateMedicine(index, "dosage", event.target.value)} />
                                        )}
                                    </div>
                                    <div className="form-field">
                                        <label className="form-label" htmlFor={`medicine-days-${index}`}>Duration (days)</label>
                                        <input id={`medicine-days-${index}`} type="number" min="1" step="1"
                                            className="form-control" required value={medicine.days}
                                            onChange={(event) => updateMedicine(index, "days", event.target.value)} />
                                    </div>
                                    <div className="form-field">
                                        <label className="form-label" htmlFor={`medicine-remarks-${index}`}>Remarks</label>
                                        <select id={`medicine-remarks-${index}`} className="form-select"
                                            value={medicine.remarks}
                                            onChange={(event) => updateMedicine(index, "remarks", event.target.value)}>
                                            <option value="">Select meal timing</option>
                                            {medicine.remarks && !mealRemarks.includes(medicine.remarks) && (
                                                <option value={medicine.remarks}>{medicine.remarks}</option>
                                            )}
                                            {mealRemarks.map((remark) => <option key={remark} value={remark}>{remark}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-field form-field-wide text-secondary">
                                        {(() => {
                                            const selectedMedicine = medicines.find((item) =>
                                                Number(item.medicineId) === Number(medicine.medicineId));
                                            const tabletCount = Number(medicine.tabletsPerDay) * Number(medicine.days);
                                            if (!selectedMedicine || !Number.isFinite(tabletCount) || tabletCount <= 0) return null;
                                            const lineTotal = tabletCount * Number(selectedMedicine.pricePerTablet);
                                            return `${tabletCount} tablets · Estimated ₹${lineTotal.toFixed(2)}`;
                                        })()}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {medicines.length === 0 && (
                            <p className="text-secondary mb-0">
                                No active medicines are in the catalog. Ask Billing to add medicines and tablet prices first.
                            </p>
                        )}
                    </div>
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Prescriptions;
