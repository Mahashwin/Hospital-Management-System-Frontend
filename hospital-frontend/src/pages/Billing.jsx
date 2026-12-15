import { useCallback, useEffect, useState } from "react";
import { getBillings, getMyBillings, updateBilling } from "../services/billingService";
import { addMedicine, getAllMedicines, updateMedicine } from "../services/medicineService";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { FaEdit, FaPlus } from "react-icons/fa";
import { getApiErrorMessage } from "../services/apiError";
import { Link } from "react-router-dom";
import { canAccessModule, getAuthenticatedUser } from "../services/authServices";

const emptyMedicine = { name: "", pricePerTablet: "", active: true };

function Billing() {
    const currentUser = getAuthenticatedUser();
    const isPatient = currentUser.role === "patient";
    const [billings, setBillings] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showBillForm, setShowBillForm] = useState(false);
    const [editingBill, setEditingBill] = useState(null);
    const [savingBill, setSavingBill] = useState(false);
    const [billForm, setBillForm] = useState({
        amount: "",
        paymentStatus: "PENDING",
        paymentDate: "",
        paymentMethod: ""
    });
    const [showMedicineForm, setShowMedicineForm] = useState(false);
    const [editingMedicine, setEditingMedicine] = useState(null);
    const [savingMedicine, setSavingMedicine] = useState(false);
    const [medicineForm, setMedicineForm] = useState(emptyMedicine);

    const loadBillings = useCallback(() => {
        setLoading(true);
        (isPatient ? getMyBillings() : getBillings())
            .then((response) => setBillings(response.data || []))
            .catch((requestError) => setError(getApiErrorMessage(requestError, "Billing records could not be loaded.")))
            .finally(() => setLoading(false));
    }, [isPatient]);

    const loadMedicines = useCallback(() => {
        getAllMedicines()
            .then((response) => setMedicines(response.data || []))
            .catch((requestError) => setError(getApiErrorMessage(requestError, "Medicine prices could not be loaded.")));
    }, []);

    useEffect(() => {
        loadBillings();
        if (!isPatient) loadMedicines();
    }, [isPatient, loadBillings, loadMedicines]);

    const openBillForm = (billing) => {
        setEditingBill(billing);
        setBillForm({
            amount: String(billing.amount ?? ""),
            paymentStatus: billing.paymentStatus || "PENDING",
            paymentDate: billing.paymentDate || "",
            paymentMethod: billing.paymentMethod || ""
        });
        setError("");
        setShowBillForm(true);
    };

    const saveBill = async (event) => {
        event.preventDefault();
        setError("");
        setSavingBill(true);
        try {
            await updateBilling(editingBill.billId, {
                amount: Number(billForm.amount),
                paymentStatus: billForm.paymentStatus.trim(),
                paymentDate: billForm.paymentDate || null,
                paymentMethod: billForm.paymentMethod.trim() || null
            });
            setShowBillForm(false);
            loadBillings();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The bill could not be updated."));
        } finally {
            setSavingBill(false);
        }
    };

    const openMedicineForm = (medicine = null) => {
        setEditingMedicine(medicine);
        setMedicineForm(medicine ? {
            name: medicine.name,
            pricePerTablet: String(medicine.pricePerTablet),
            active: medicine.active
        } : { ...emptyMedicine });
        setError("");
        setShowMedicineForm(true);
    };

    const saveMedicine = async (event) => {
        event.preventDefault();
        setError("");
        setSavingMedicine(true);
        try {
            const payload = {
                name: medicineForm.name.trim(),
                pricePerTablet: Number(medicineForm.pricePerTablet),
                active: medicineForm.active
            };
            if (editingMedicine) await updateMedicine(editingMedicine.medicineId, payload);
            else await addMedicine(payload);
            setShowMedicineForm(false);
            loadMedicines();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The medicine price could not be saved."));
        } finally {
            setSavingMedicine(false);
        }
    };

    const toggleMedicineActive = async (medicine) => {
        try {
            await updateMedicine(medicine.medicineId, {
                name: medicine.name,
                pricePerTablet: medicine.pricePerTablet,
                active: !medicine.active
            });
            loadMedicines();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The medicine status could not be updated."));
        }
    };

    return (
        <AppLayout title={isPatient ? "My Bills" : "Billing"}
            subtitle={isPatient ? "Review bills generated for your prescriptions" : "Verify medicine bills and update payment details"}>
            {error && <div className="error-alert" role="alert">{error}</div>}
            {!isPatient && <section className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <div>
                        <h2 className="h5 mb-1">Medicine catalog</h2>
                        <p className="text-secondary mb-0">Set the price charged for each tablet.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => openMedicineForm()}>
                        <FaPlus className="me-2" />Add medicine
                    </button>
                </div>
                <DataTable columns={[
                    { key: "name", label: "Medicine", render: (row) => <strong>{row.name}</strong> },
                    { key: "pricePerTablet", label: "Price per tablet", render: (row) => `₹${Number(row.pricePerTablet).toFixed(2)}` },
                    { key: "active", label: "Status", render: (row) => row.active ? "Active" : "Inactive" },
                    { key: "actions", label: "Actions", render: (row) => (
                        <>
                            <button className="action-button" title="Edit price" onClick={() => openMedicineForm(row)}><FaEdit /></button>
                            <button className="btn btn-sm btn-outline-secondary ms-2"
                                onClick={() => toggleMedicineActive(row)}>
                                {row.active ? "Deactivate" : "Activate"}
                            </button>
                        </>
                    ) }
                ]} rows={medicines} rowKey="medicineId" emptyMessage="No medicines in the catalog yet." />
            </section>}

            <section>
                <div className="toolbar">
                    <div className="search-box">
                        <input className="form-control" value={search}
                            onChange={(event) => setSearch(event.target.value)} placeholder="Search bills, patients, medicines, or status" />
                    </div>
                    <button className="btn btn-outline-secondary" type="button" onClick={loadBillings} disabled={loading}>
                        Refresh bills
                    </button>
                    <span className="text-secondary">{billings.length} bills</span>
                </div>
                {loading ? <div className="loading-state">Loading billing records...</div> : (
                    <DataTable columns={[
                        { key: "billId", label: "Bill ID" },
                        { key: "amount", label: "Amount", render: (row) => <strong>₹{Number(row.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong> },
                        { key: "prescriptionDetails", label: "Bill items", render: (row) => (
                            <ul className="list-unstyled mb-0">
                                <li>Doctor consultation: ₹{Number(row.consultationFee ?? 400).toFixed(2)}</li>
                                {(row.labTests || []).map((labTest) => (
                                    <li key={labTest.labOrderId}>
                                        Lab test: {labTest.testName}
                                        {labTest.status === "COMPLETED"
                                            ? ` — ₹${Number(labTest.testPrice || 0).toFixed(2)}`
                                            : " — Pending, not charged"}
                                    </li>
                                ))}
                                {(row.prescriptionDetails || []).map((detail) => {
                                    const hasPricing = detail.tabletsPerDay != null && detail.days != null && detail.pricePerTablet != null;
                                    const tabletCount = hasPricing ? Number(detail.tabletsPerDay) * Number(detail.days) : null;
                                    const lineTotal = hasPricing ? tabletCount * Number(detail.pricePerTablet) : null;
                                    return <li key={detail.prescriptionDetailId}>
                                        {detail.medicineName}: {detail.tabletsPerDay ?? "—"}/day × {detail.days ?? "—"} days
                                        {" · "}{detail.pricePerTablet == null
                                            ? "Price unavailable"
                                            : `₹${Number(detail.pricePerTablet).toFixed(2)}/tablet`}
                                        {lineTotal == null ? "" : ` = ₹${lineTotal.toFixed(2)}`}
                                    </li>;
                                })}
                            </ul>
                        ) },
                        { key: "paymentStatus", label: "Status", render: (row) => <span className={`status-badge status-${String(row.paymentStatus).toLowerCase()}`}>{row.paymentStatus}</span> },
                        { key: "patient", label: "Patient", render: (row) => row.patient?.name
                            ? (isPatient ? row.patient.name : <Link className="record-link" to="/patients">{row.patient.name}</Link>) : "—" },
                        { key: "appointment", label: "Appointment", render: (row) => row.appointment?.appointmentId
                            ? (canAccessModule(currentUser.role, "/appointments")
                                ? <Link className="record-link" to="/appointments">#{row.appointment.tokenNo ?? row.appointment.appointmentId}</Link>
                                : `#${row.appointment.tokenNo ?? row.appointment.appointmentId}`) : "—" },
                        { key: "paymentDate", label: "Payment Date" },
                        { key: "paymentMethod", label: "Payment Method", render: (row) => row.paymentMethod || "—" },
                        ...(!isPatient ? [{ key: "actions", label: "Actions", render: (row) => (
                            <button className="action-button" title="Update payment" onClick={() => openBillForm(row)}><FaEdit /></button>
                        ) }] : [])
                    ]} rows={billings.filter((row) =>
                        `${row.billId} ${row.paymentStatus} ${row.paymentMethod || ""} ${row.patient?.name || ""} ${(row.prescriptionDetails || []).map((detail) => detail.medicineName).join(" ")}`
                            .toLowerCase().includes(search.toLowerCase())
                    )} rowKey="billId" emptyMessage="Bills are created automatically when prescriptions are saved." />
                )}
            </section>

            {showBillForm && !isPatient && <FormDialog title="Review and update bill"
                description="Verify the prescribed items, correct the bill amount if needed, and update payment details."
                onClose={() => setShowBillForm(false)} onSubmit={saveBill}
                submitLabel="Save bill" submitting={savingBill} error={error}>
                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label" htmlFor="bill-amount">Verified amount (₹)</label>
                        <input id="bill-amount" type="number" min="0" step="0.01" required className="form-control"
                            value={billForm.amount}
                            onChange={(event) => setBillForm({ ...billForm, amount: event.target.value })} />
                    </div>
                    <div className="form-field form-field-wide">
                        <label className="form-label">Bill items</label>
                        <ul className="mb-0">
                            <li>Doctor consultation: ₹{Number(editingBill?.consultationFee ?? 400).toFixed(2)}</li>
                            {(editingBill?.labTests || []).map((labTest) => (
                                <li key={labTest.labOrderId}>
                                    Lab test: {labTest.testName}
                                    {labTest.status === "COMPLETED"
                                        ? ` — ₹${Number(labTest.testPrice || 0).toFixed(2)}`
                                        : " — Pending, not charged"}
                                </li>
                            ))}
                            {(editingBill?.prescriptionDetails || []).map((detail) => {
                                const hasPricing = detail.tabletsPerDay != null && detail.days != null && detail.pricePerTablet != null;
                                const tabletCount = hasPricing ? Number(detail.tabletsPerDay) * Number(detail.days) : null;
                                const lineTotal = hasPricing ? tabletCount * Number(detail.pricePerTablet) : null;
                                return <li key={detail.prescriptionDetailId}>
                                    {detail.medicineName}: {detail.tabletsPerDay ?? "—"}/day × {detail.days ?? "—"} days
                                    {" · "}{detail.pricePerTablet == null
                                        ? "Price unavailable"
                                        : `₹${Number(detail.pricePerTablet).toFixed(2)}/tablet`}
                                    {lineTotal == null ? "" : ` = ₹${lineTotal.toFixed(2)}`}
                                    {detail.dosage ? ` · ${detail.dosage}` : ""}
                                </li>;
                            })}
                        </ul>
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="bill-status">Payment status</label>
                        <select id="bill-status" className="form-select" required value={billForm.paymentStatus}
                            onChange={(event) => setBillForm({ ...billForm, paymentStatus: event.target.value })}>
                            {!["PENDING", "PAID", "UNPAID", "OVERDUE"].includes(billForm.paymentStatus.toUpperCase())
                                && <option value={billForm.paymentStatus}>{billForm.paymentStatus}</option>}
                            <option>PENDING</option><option>PAID</option><option>UNPAID</option><option>OVERDUE</option>
                        </select>
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="bill-date">Payment date</label>
                        <input id="bill-date" type="date" className="form-control" value={billForm.paymentDate}
                            onChange={(event) => setBillForm({ ...billForm, paymentDate: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="bill-method">Payment method</label>
                        <input id="bill-method" className="form-control" value={billForm.paymentMethod}
                            onChange={(event) => setBillForm({ ...billForm, paymentMethod: event.target.value })} />
                    </div>
                </div>
            </FormDialog>}

            {showMedicineForm && !isPatient && <FormDialog title={editingMedicine ? "Edit medicine price" : "Add medicine price"}
                description="Enter the catalog medicine name and amount charged per tablet."
                onClose={() => setShowMedicineForm(false)} onSubmit={saveMedicine}
                submitLabel={editingMedicine ? "Save medicine" : "Add medicine"} submitting={savingMedicine} error={error}>
                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label" htmlFor="catalog-medicine-name">Medicine name</label>
                        <input id="catalog-medicine-name" className="form-control" required value={medicineForm.name}
                            onChange={(event) => setMedicineForm({ ...medicineForm, name: event.target.value })} />
                    </div>
                    <div className="form-field">
                        <label className="form-label" htmlFor="catalog-price">Price per tablet (₹)</label>
                        <input id="catalog-price" type="number" min="0.01" step="0.01" className="form-control" required
                            value={medicineForm.pricePerTablet}
                            onChange={(event) => setMedicineForm({ ...medicineForm, pricePerTablet: event.target.value })} />
                    </div>
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Billing;
