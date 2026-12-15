import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaPlus, FaCheckCircle, FaEdit, FaEye, FaSearch } from "react-icons/fa";
import { getAuthenticatedUser } from "../services/authServices";
import { getAppointments, getMyAppointments } from "../services/appointmentService";
import { getApiErrorMessage } from "../services/apiError";
import {
    addLabTest,
    completeLabOrderWithFile,
    getAllLabTests,
    getLabReportFile,
    getLabTests,
    getLabOrders,
    getMyLabOrders,
    prescribeLabTests,
    updateDoctorLabAction,
    updateCompletedLabReport,
    updateLabTest
} from "../services/labService";

const emptyTest = { testName: "", price: "", active: true };

function Lab() {
    const currentUser = getAuthenticatedUser();
    const role = currentUser.role;
    const isPatient = role === "patient";
    const isDoctor = role === "doctor";
    const isLabAssistant = role === "lab_assistant";
    const canManageCatalog = role === "admin" || isLabAssistant;
    const canPrescribeTests = isDoctor || role === "admin";

    const [tests, setTests] = useState([]);
    const [orders, setOrders] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showPrescribeForm, setShowPrescribeForm] = useState(false);
    const [showTestForm, setShowTestForm] = useState(false);
    const [showReportForm, setShowReportForm] = useState(false);
    const [showActionForm, setShowActionForm] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedActionOrder, setSelectedActionOrder] = useState(null);
    const [editingTest, setEditingTest] = useState(null);
    const [saving, setSaving] = useState(false);
    const [actionText, setActionText] = useState("");
    const [prescribeForm, setPrescribeForm] = useState({
        appointmentId: "",
        labTestIds: [],
        prescriptionDate: new Date().toISOString().slice(0, 10)
    });
    const [testForm, setTestForm] = useState(emptyTest);
    const [reportForm, setReportForm] = useState({ reportText: "", completionDate: new Date().toISOString().slice(0, 10), file: null });

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const testRequest = canManageCatalog ? getAllLabTests() : getLabTests();
                const orderRequest = isPatient ? getMyLabOrders() : getLabOrders();
                const [testResponse, orderResponse] = await Promise.all([testRequest, orderRequest]);
                setTests(testResponse.data || []);
                setOrders(orderResponse.data || []);
                if (isDoctor) {
                    const appointmentResponse = await getMyAppointments();
                    setAppointments(appointmentResponse.data || []);
                } else if (role === "admin") {
                    const appointmentResponse = await getAppointments();
                    setAppointments(appointmentResponse.data || []);
                }
            } catch (requestError) {
                setError(getApiErrorMessage(requestError, "Lab data could not be loaded."));
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [role, canManageCatalog, isDoctor, isPatient]);

    const openPrescribeForm = () => {
        setPrescribeForm({
            appointmentId: "",
            labTestIds: [],
            prescriptionDate: new Date().toISOString().slice(0, 10)
        });
        setError("");
        setShowPrescribeForm(true);
    };

    const savePrescription = async (event) => {
        event.preventDefault();
        if (!prescribeForm.appointmentId) {
            setError("Select an appointment before prescribing lab tests.");
            return;
        }
        if (prescribeForm.labTestIds.length === 0) {
            setError("Select at least one lab test.");
            return;
        }
        setSaving(true);
        setError("");
        try {
            await prescribeLabTests({
                ...prescribeForm,
                appointmentId: Number(prescribeForm.appointmentId),
                labTestIds: prescribeForm.labTestIds.map(Number)
            });
            setSuccess("Lab tests prescribed successfully.");
            setShowPrescribeForm(false);
            const response = await getLabOrders();
            setOrders(response.data || []);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Lab tests could not be prescribed."));
        } finally {
            setSaving(false);
        }
    };

    const openTestForm = (test = null) => {
        setEditingTest(test);
        setTestForm(test ? {
            testName: test.testName,
            price: String(test.price),
            active: test.active
        } : emptyTest);
        setError("");
        setShowTestForm(true);
    };

    const saveTest = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const payload = {
                testName: testForm.testName.trim(),
                price: Number(testForm.price),
                active: testForm.active
            };
            if (editingTest) await updateLabTest(editingTest.labTestId, payload);
            else await addLabTest(payload);
            setSuccess("Lab test saved.");
            setShowTestForm(false);
            const response = await getAllLabTests();
            setTests(response.data || []);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Lab test could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const openReportForm = (order) => {
        setSelectedOrder(order);
        setReportForm({
            reportText: order.reportText || "",
            completionDate: order.completionDate || new Date().toISOString().slice(0, 10),
            file: null
        });
        setError("");
        setShowReportForm(true);
    };

    const saveReport = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const formData = new FormData();
            formData.append("reportText", reportForm.reportText);
            formData.append("completionDate", reportForm.completionDate);
            if (reportForm.file) formData.append("file", reportForm.file);
            const editingReport = selectedOrder.status === "COMPLETED";
            if (editingReport) {
                await updateCompletedLabReport(selectedOrder.labOrderId, formData);
            } else {
                await completeLabOrderWithFile(selectedOrder.labOrderId, formData);
            }
            setSuccess(editingReport
                ? "Lab report updated."
                : "Lab report completed and test charges added to the appointment bill.");
            setShowReportForm(false);
            const response = await getLabOrders();
            setOrders(response.data || []);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Lab report could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const openReportFile = async (order) => {
        const reportWindow = window.open("about:blank", "_blank");
        if (!reportWindow) {
            setError("Allow pop-ups to view the lab report.");
            return;
        }
        setError("");
        try {
            const response = await getLabReportFile(order.labOrderId);
            const reportUrl = URL.createObjectURL(response.data);
            reportWindow.opener = null;
            reportWindow.location.replace(reportUrl);
            window.setTimeout(() => URL.revokeObjectURL(reportUrl), 60000);
        } catch (requestError) {
            reportWindow.close();
            setError(getApiErrorMessage(requestError, "Lab report file could not be opened."));
        }
    };

    const openActionForm = (order) => {
        setSelectedActionOrder(order);
        setActionText(order.reportAction || "");
        setError("");
        setShowActionForm(true);
    };

    const saveAction = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            await updateDoctorLabAction(selectedActionOrder.labOrderId, actionText);
            setSuccess("Lab report action updated and shared with the patient.");
            setShowActionForm(false);
            const response = await getLabOrders();
            setOrders(response.data || []);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Lab report action could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const filteredOrders = orders.filter((order) =>
        `${order.labOrderId} ${order.testName} ${order.status} ${order.appointment?.patient?.name || ""} ${order.appointment?.tokenNo || ""}`
            .toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AppLayout
            title={isPatient ? "My Lab Reports" : "Lab"}
            subtitle={isPatient ? "Review your prescribed tests and reports" : "Manage test prescriptions, results, and test charges"}
            actions={
                <>
                    {canPrescribeTests && <button className="btn btn-primary me-2" onClick={openPrescribeForm}><FaPlus className="me-2" />Prescribe Test</button>}
                    {canManageCatalog && <button className="btn btn-primary" onClick={() => openTestForm()}><FaPlus className="me-2" />Add Test</button>}
                </>
            }>
            {error && <div className="error-alert" role="alert">{error}</div>}
            {success && <div className="alert alert-success" role="status">{success}</div>}

            {canManageCatalog && (
                <section className="mb-4">
                    <h2 className="h5 mb-3">Lab test catalog</h2>
                    <DataTable
                        columns={[
                            { key: "labTestId", label: "ID" },
                            { key: "testName", label: "Test", render: (row) => <strong>{row.testName}</strong> },
                            { key: "price", label: "Price", render: (row) => `₹${Number(row.price || 0).toFixed(2)}` },
                            { key: "active", label: "Status", render: (row) => row.active ? "Active" : "Inactive" },
                            { key: "actions", label: "Actions", render: (row) => (
                                <button className="action-button" title="Edit test" onClick={() => openTestForm(row)}>Edit</button>
                            ) }
                        ]}
                        rows={tests}
                        rowKey="labTestId"
                        emptyMessage="No lab tests in the catalog."
                    />
                </section>
            )}

            <section>
                <div className="toolbar">
                    <div className="search-box"><FaSearch /><input className="form-control" value={search}
                        onChange={(event) => setSearch(event.target.value)} placeholder="Search tests, patients, or status" /></div>
                    <span className="text-secondary">{filteredOrders.length} lab orders</span>
                </div>
                {loading ? <div className="loading-state">Loading lab orders...</div> : (
                    <DataTable
                        columns={[
                            { key: "labOrderId", label: "Order ID" },
                            { key: "testName", label: "Test", render: (row) => <strong>{row.testName}</strong> },
                            { key: "patient", label: "Patient", render: (row) => row.appointment?.patient?.name || "—" },
                            { key: "appointment", label: "Appointment", render: (row) => row.appointment?.tokenNo
                                ? `#${row.appointment.tokenNo}` : row.appointment?.appointmentId ? `#${row.appointment.appointmentId}` : "—" },
                            { key: "testPrice", label: "Price", render: (row) => `₹${Number(row.testPrice || 0).toFixed(2)}` },
                            { key: "status", label: "Status", render: (row) => <span className={`status-badge status-${String(row.status).toLowerCase()}`}>{row.status}</span> },
                            { key: "reportText", label: "Report", render: (row) => (
                                <div>
                                    {row.reportText && <div>{row.reportText}</div>}
                                    {row.reportFileName && (isDoctor
                                        ? <button type="button" className="action-button" title="View report file"
                                            onClick={() => openReportFile(row)}><FaEye /> View {row.reportFileName}</button>
                                        : <div>{row.reportFileName}</div>)}
                                    {!row.reportText && !row.reportFileName && "—"}
                                </div>
                            ) },
                            { key: "reportAction", label: "Action", render: (row) => (
                                <div>
                                    {row.reportAction && <div>{row.reportAction}</div>}
                                    {isDoctor && row.status === "COMPLETED" && (
                                        <button type="button" className="action-button"
                                            onClick={() => openActionForm(row)}>
                                            <FaEdit /> {row.reportAction ? "Edit action" : "Add action"}
                                        </button>
                                    )}
                                    {isLabAssistant && (
                                        <button type="button" className="action-button"
                                            title={row.status === "COMPLETED" ? "Edit report" : "Complete test"}
                                            onClick={() => openReportForm(row)}>
                                            {row.status === "COMPLETED" ? <><FaEdit /> Edit report</> : <><FaCheckCircle /> Complete</>}
                                        </button>
                                    )}
                                    {!row.reportAction && !isDoctor && !isLabAssistant && "—"}
                                </div>
                            ) },
                        ]}
                        rows={filteredOrders}
                        rowKey="labOrderId"
                        emptyMessage="No lab tests have been prescribed."
                    />
                )}
            </section>

            {showPrescribeForm && <FormDialog title="Prescribe lab tests"
                description="Select the appointment and tests to add to the patient Lab module."
                onClose={() => setShowPrescribeForm(false)} onSubmit={savePrescription}
                submitLabel="Prescribe tests" submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field form-field-wide">
                        <label className="form-label" htmlFor="lab-appointment">Appointment</label>
                        <select id="lab-appointment" className="form-select" required value={prescribeForm.appointmentId}
                            onChange={(event) => setPrescribeForm({ ...prescribeForm, appointmentId: event.target.value })}>
                            <option value="">Select an appointment</option>
                            {appointments.map((appointment) => (
                                <option key={appointment.appointmentId} value={appointment.appointmentId}>
                                    #{appointment.tokenNo || appointment.appointmentId} — {appointment.patient?.name || "Patient"}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="lab-prescription-date">Prescription date</label>
                        <input id="lab-prescription-date" type="date" className="form-control" required
                            value={prescribeForm.prescriptionDate}
                            onChange={(event) => setPrescribeForm({ ...prescribeForm, prescriptionDate: event.target.value })} />
                    </div>
                    <div className="form-field form-field-wide">
                        <label className="form-label">Tests</label>
                        {tests.filter((test) => test.active).map((test) => (
                            <label className="d-block mb-2" key={test.labTestId}>
                                <input type="checkbox" className="me-2"
                                    checked={prescribeForm.labTestIds.includes(String(test.labTestId))}
                                    onChange={(event) => setPrescribeForm((current) => ({
                                        ...current,
                                        labTestIds: event.target.checked
                                            ? [...current.labTestIds, String(test.labTestId)]
                                            : current.labTestIds.filter((id) => id !== String(test.labTestId))
                                    }))} />
                                {test.testName} — ₹{Number(test.price).toFixed(2)}
                            </label>
                        ))}
                    </div>
                </div>
            </FormDialog>}

            {showTestForm && <FormDialog title={editingTest ? "Edit lab test" : "Add lab test"}
                description="Set the test name and price charged to the patient's appointment bill."
                onClose={() => setShowTestForm(false)} onSubmit={saveTest}
                submitLabel={editingTest ? "Save test" : "Add test"} submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label" htmlFor="lab-test-name">Test name</label>
                        <input id="lab-test-name" className="form-control" required value={testForm.testName}
                            onChange={(event) => setTestForm({ ...testForm, testName: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="lab-test-price">Price (₹)</label>
                        <input id="lab-test-price" type="number" min="0.01" step="0.01" className="form-control" required
                            value={testForm.price} onChange={(event) => setTestForm({ ...testForm, price: event.target.value })} />
                    </div>
                    <div className="form-field form-field-wide">
                        <label className="d-flex align-items-center gap-2">
                            <input type="checkbox" checked={testForm.active}
                                onChange={(event) => setTestForm({ ...testForm, active: event.target.checked })} />
                            Active
                        </label>
                    </div>
                </div>
            </FormDialog>}

            {showReportForm && <FormDialog title={`${selectedOrder?.status === "COMPLETED" ? "Edit" : "Complete"} ${selectedOrder?.testName || "lab test"}`}
                description={selectedOrder?.status === "COMPLETED"
                    ? "Update the report details. Leave the file empty to keep the current upload."
                    : "Enter the report and optionally upload a PDF or image. The test will be added to the appointment bill."}
                onClose={() => setShowReportForm(false)} onSubmit={saveReport}
                submitLabel={selectedOrder?.status === "COMPLETED" ? "Save changes" : "Complete test"} submitting={saving} error={error}>
                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label" htmlFor="lab-completion-date">Completion date</label>
                        <input id="lab-completion-date" type="date" className="form-control" required
                            value={reportForm.completionDate}
                            onChange={(event) => setReportForm({ ...reportForm, completionDate: event.target.value })} />
                    </div>
                    <div className="form-field form-field-wide">
                        <label className="form-label" htmlFor="lab-report-text">Report</label>
                        <textarea id="lab-report-text" className="form-control" rows="5"
                            value={reportForm.reportText}
                            onChange={(event) => setReportForm({ ...reportForm, reportText: event.target.value })} />
                    </div>
                    <div className="form-field form-field-wide">
                        <label className="form-label" htmlFor="lab-report-file">Report file</label>
                        {selectedOrder?.reportFileName && <p className="text-secondary mb-2">Current file: {selectedOrder.reportFileName}</p>}
                        <input id="lab-report-file" type="file" className="form-control"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(event) => setReportForm({ ...reportForm, file: event.target.files?.[0] || null })} />
                    </div>
                </div>
            </FormDialog>}

            {showActionForm && <FormDialog title={`Update action for ${selectedActionOrder?.testName || "lab report"}`}
                description="This action or recommendation will be visible to the patient."
                onClose={() => setShowActionForm(false)} onSubmit={saveAction}
                submitLabel="Save action" submitting={saving} error={error}>
                <div className="form-field">
                    <label className="form-label" htmlFor="lab-report-action">Action / recommendation</label>
                    <textarea id="lab-report-action" className="form-control" rows="5"
                        value={actionText}
                        onChange={(event) => setActionText(event.target.value)} />
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Lab;
