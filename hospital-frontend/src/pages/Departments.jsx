import { useEffect, useState } from "react";
import { FaEdit, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import AppLayout from "../components/AppLayout";
import DataTable from "../components/DataTable";
import FormDialog from "../components/FormDialog";
import { addDepartment, deleteDepartment, getDepartments, updateDepartment } from "../services/departmentService";
import { getApiErrorMessage } from "../services/apiError";

function Departments() {
    const [departments, setDepartments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deptName, setDeptName] = useState("");

    const loadDepartments = () => {
        setLoading(true);
        getDepartments()
            .then((response) => setDepartments(response.data || []))
            .catch((requestError) => setError(getApiErrorMessage(requestError, "Departments could not be loaded.")))
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadDepartments(); }, []);

    const openForm = (department = null) => {
        setEditing(department);
        setDeptName(department?.deptName || "");
        setError("");
        setShowForm(true);
    };

    const saveDepartment = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const payload = { deptName: deptName.trim() };
            if (editing) await updateDepartment(editing.deptId, payload);
            else await addDepartment(payload);
            setShowForm(false);
            loadDepartments();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The department could not be saved."));
        } finally {
            setSaving(false);
        }
    };

    const removeDepartment = async (department) => {
        if (!window.confirm(`Delete ${department.deptName}?`)) return;
        try {
            await deleteDepartment(department.deptId);
            loadDepartments();
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "The department could not be deleted."));
        }
    };

    const filtered = departments.filter((department) =>
        department.deptName.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AppLayout title="Departments" subtitle="Manage hospital departments"
            actions={<button className="btn btn-primary" onClick={() => openForm()}><FaPlus className="me-2" />Add Department</button>}>
            {error && <div className="error-alert" role="alert">{error}</div>}
            <div className="toolbar">
                <div className="search-box"><FaSearch /><input className="form-control" value={search}
                    onChange={(event) => setSearch(event.target.value)} placeholder="Search departments" /></div>
                <span className="text-secondary">{filtered.length} departments</span>
            </div>
            {loading ? <div className="loading-state">Loading departments...</div> : (
                <DataTable columns={[
                    { key: "deptId", label: "Department ID" },
                    { key: "deptName", label: "Department", render: (row) => <strong>{row.deptName}</strong> },
                    { key: "actions", label: "Actions", render: (row) => (
                        <>
                            <button className="action-button" title="Edit" onClick={() => openForm(row)}><FaEdit /></button>
                            <button className="action-button danger" title="Delete" onClick={() => removeDepartment(row)}><FaTrash /></button>
                        </>
                    )}
                ]} rows={filtered} rowKey="deptId" />
            )}
            {showForm && <FormDialog title={editing ? "Edit department" : "Add a department"}
                description="Enter the department name."
                onClose={() => setShowForm(false)} onSubmit={saveDepartment}
                submitLabel={editing ? "Save changes" : "Add department"} submitting={saving} error={error}>
                <div className="form-field">
                    <label className="form-label" htmlFor="department-name">Department name</label>
                    <input id="department-name" className="form-control" required value={deptName}
                        onChange={(event) => setDeptName(event.target.value)} />
                </div>
            </FormDialog>}
        </AppLayout>
    );
}

export default Departments;
