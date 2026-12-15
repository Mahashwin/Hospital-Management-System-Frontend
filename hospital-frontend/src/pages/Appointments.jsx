import { useCallback, useEffect, useState } from "react";
import { getAppointments, getMyAppointments, addAppointment, updateAppointment, deleteAppointment, approveAppointment as approveAppointmentRequest } from "../services/appointmentService";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaSearch, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { getDoctors } from "../services/doctorService";
import { getPatients } from "../services/patientService";
import { Link, useNavigate } from "react-router-dom";
import { canAccessModule, getAuthenticatedUser, isPatientRole, isReceptionistRole } from "../services/authServices";

const getLocalDateString = () => {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

const getNextLocalMinuteString = () => {
    const time = new Date();
    time.setSeconds(0, 0);
    time.setMinutes(time.getMinutes() + 1);
    return `${String(time.getHours()).padStart(2, "0")}:${String(time.getMinutes()).padStart(2, "0")}`;
};

function Appointments() {

    const currentUser = getAuthenticatedUser();
    const navigate = useNavigate();
    const minimumAppointmentDate = getLocalDateString();
    const minimumAppointmentTime = getNextLocalMinuteString();
    const isPatient = isPatientRole(currentUser.role);
    const isDoctor = currentUser.role === "doctor";
    const isReceptionist = isReceptionistRole(currentUser.role);
    const [appointments, setAppointments] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [patients, setPatients] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const emptyForm = { appointmentDate: "", appointmentTime: "", status: isPatient ? "PENDING" : "SCHEDULED", patientId: "", doctorId: "" };
    const [form, setForm] = useState(emptyForm);

    const loadAppointments = useCallback(() => {
        (isPatient || isDoctor ? getMyAppointments() : getAppointments())
            .then(response => {
                setAppointments(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => setError(getApiErrorMessage(requestError, "Appointments could not be loaded.")))
            .finally(() => setLoading(false));
    }, [isPatient, isDoctor]);

    useEffect(() => {
        loadAppointments();
        const supportingData = isPatient ? [getDoctors()] : [getDoctors(), getPatients()];
        Promise.all(supportingData)
            .then(([doctorResponse, patientResponse]) => {
                setDoctors(doctorResponse.data || []);
                if (patientResponse) setPatients(patientResponse.data || []);
            })
            .catch((requestError) => setError(getApiErrorMessage(requestError, "Doctors and patients could not be loaded.")));
    }, [isPatient, loadAppointments]);

    const saveAppointment = async (event) => {
        event.preventDefault();
        setError("");
        if (!editing && form.appointmentDate < minimumAppointmentDate) {
            setError("Appointments cannot be created for past dates.");
            return;
        }
        if (!editing && new Date(`${form.appointmentDate}T${form.appointmentTime}`) <= new Date()) {
            setError("Appointments cannot be created for past dates or times.");
            return;
        }
        setSaving(true);
        try {
            const payload = {
                appointmentDate: form.appointmentDate.trim(),
                appointmentTime: form.appointmentTime.trim(),
                status: isPatient ? "PENDING" : isReceptionist ? "SCHEDULED" : form.status.trim(),
                doctor: { doctorId: Number(form.doctorId) }
            };
            if (!isPatient) {
                payload.patient = { patientId: Number(form.patientId) };
            }
            const shouldCreateMedicalRecord = isDoctor && editing
                && String(editing.status).toUpperCase() !== "COMPLETED"
                && payload.status.toUpperCase() === "COMPLETED";
            if (editing) await updateAppointment(editing.appointmentId, payload);
            else await addAppointment(payload);
            setShowForm(false);
            setEditing(null);
            if (shouldCreateMedicalRecord) {
                navigate("/medical-records", {
                    state: {
                        createMedicalRecord: true,
                        patientId: editing.patient?.patientId,
                        createdDate: editing.appointmentDate
                    }
                });
            } else {
                loadAppointments();
            }
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The appointment could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const openForm = (appointment = null) => {
        setEditing(appointment);
        setForm(appointment ? {
            appointmentDate: appointment.appointmentDate || "",
            appointmentTime: appointment.appointmentTime || "",
            status: appointment.status || "SCHEDULED",
            patientId: appointment.patient?.patientId ?? "",
            doctorId: appointment.doctor?.doctorId ?? ""
        } : { ...emptyForm, status: isPatient ? "PENDING" : "SCHEDULED" });
        setShowForm(true);
        setError("");
    };

    const removeAppointment = async (appointment) => {
        if (!window.confirm("Cancel this appointment?")) return;
        try { await deleteAppointment(appointment.appointmentId); loadAppointments(); }
        catch { setError("The appointment could not be cancelled."); }
    };

    const approveAppointment = async (appointment) => {
        try {
            await approveAppointmentRequest(appointment.appointmentId);
            loadAppointments();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The appointment could not be approved."));
        }
    };

    const filtered = appointments.filter((row) =>
        `${row.tokenNo} ${row.status} ${row.appointmentDate}`.toLowerCase().includes(search.toLowerCase())
    );

    return (

        <AppLayout title="Appointments" subtitle="Schedule and track patient visits"
            actions={!isDoctor && <button className="btn btn-primary" onClick={() => openForm()}><FaPlus className="me-2" />{isPatient ? "Request Appointment" : "New Appointment"}</button>}>
            {error && <div className="error-alert">{error}</div>}
            {isPatient && <p className="text-secondary">Your appointment requests are sent to reception for approval.</p>}
            {isDoctor && <p className="text-secondary">Showing only appointments assigned to your doctor profile.</p>}
            <div className="toolbar"><div className="search-box"><FaSearch /><input className="form-control" value={search}
                onChange={(e) => setSearch(e.target.value)} placeholder="Search appointments" /></div>
                <span className="text-secondary">{filtered.length} results</span></div>
            {loading ? <div className="loading-state">Loading appointments...</div> : (
                <DataTable columns={[
                    { key: "appointmentId", label: "ID" },
                    { key: "tokenNo", label: "Appointment No.", render: (row) => row.tokenNo ? <strong>#{row.tokenNo}</strong> : "—" },
                    ...(!isPatient ? [{ key: "patient", label: "Patient", render: (row) => row.patient?.name
                        ? <Link className="record-link" to="/patients">{row.patient.name}</Link> : "—" }] : []),
                    { key: "doctor", label: "Doctor", render: (row) => row.doctor?.name
                        ? (canAccessModule(currentUser.role, "/doctors")
                            ? <Link className="record-link" to="/doctors">{row.doctor.name}</Link>
                            : row.doctor.name) : "—" },
                    { key: "appointmentDate", label: "Date" },
                    { key: "appointmentTime", label: "Time" },
                    { key: "status", label: "Status", render: (row) => <span className={`status-badge status-${String(row.status).toLowerCase()}`}>{row.status}</span> },
                    { key: "actions", label: "Actions", render: (row) => (
                        <>
                            {isReceptionist && String(row.status).toUpperCase() === "PENDING" && <button className="btn btn-sm btn-success me-2"
                                onClick={() => approveAppointment(row)}>Approve</button>}
                            {!isPatient && !isReceptionist && <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>}
                            {!isPatient && !isReceptionist && <button className="action-button danger" title="Cancel" onClick={() => removeAppointment(row)}><FaTrash /></button>}
                        </>
                    ) }
                ]} rows={filtered} rowKey="appointmentId" />
            )}
            {showForm && <FormDialog title={editing ? "Edit appointment" : "Schedule an appointment"}
                description={isPatient
                    ? "Choose the doctor you want to consult. That doctor will be linked to this appointment; reception will review your request. The appointment number is assigned automatically."
                    : "Enter the visit date, time, and current status. The appointment number is assigned automatically."}
                onClose={() => setShowForm(false)} onSubmit={saveAppointment}
                submitLabel={editing ? "Save changes" : "Create appointment"} submitting={saving} error={error}>
                <div className="form-grid">
                    {!isPatient && !isDoctor && <div className="form-field"><label className="form-label" htmlFor="appointment-patient">Patient</label>
                        <select id="appointment-patient" className="form-select" required value={form.patientId}
                            onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                            <option value="">Select a patient</option>
                            {patients.map((patient) => <option key={patient.patientId} value={patient.patientId}>{patient.name}</option>)}
                        </select></div>}
                    {!isDoctor && <div className="form-field form-field-wide"><label className="form-label" htmlFor="appointment-doctor">Doctor</label>
                        <select id="appointment-doctor" className="form-select" required value={form.doctorId}
                            onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                            <option value="">Select a doctor</option>
                            {doctors.map((doctor) => <option key={doctor.doctorId} value={doctor.doctorId}>Dr. {doctor.name} — {doctor.department?.deptName || "No department"}</option>)}
                        </select></div>}
                    {isDoctor && editing && <div className="form-field form-field-wide">
                        <label className="form-label">Doctor</label>
                        <input className="form-control" value={editing.doctor?.name || "Your doctor profile"} disabled readOnly />
                    </div>}
                    <div className="form-field"><label className="form-label" htmlFor="appointment-date">Appointment date</label>
                        <input id="appointment-date" type="date" required className="form-control" value={form.appointmentDate}
                            min={editing ? undefined : minimumAppointmentDate}
                            onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })} /></div>
                    <div className="form-field"><label className="form-label" htmlFor="appointment-time">Appointment time</label>
                        <input id="appointment-time" type="time" required className="form-control" value={form.appointmentTime}
                            min={!editing && form.appointmentDate === minimumAppointmentDate ? minimumAppointmentTime : undefined}
                            onChange={(e) => setForm({ ...form, appointmentTime: e.target.value })} /></div>
                    {!isPatient && !isReceptionist && <div className="form-field form-field-wide"><label className="form-label" htmlFor="appointment-status">Status</label>
                        <select id="appointment-status" className="form-select" required value={form.status}
                            onChange={(e) => setForm({ ...form, status: e.target.value })}>
                            <option>SCHEDULED</option><option>PENDING</option><option>COMPLETED</option><option>CANCELLED</option>
                        </select></div>}
                </div>
            </FormDialog>}
        </AppLayout>

    );
}

export default Appointments;