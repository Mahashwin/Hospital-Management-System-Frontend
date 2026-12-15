import { HashRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import Appointments from "../pages/Appointments";
import Patients from "../pages/Patients";
import Prescriptions from "../pages/Prescriptions";
import Billing from "../pages/Billing";
import MedicalRecords from "../pages/MedicalRecords";
import PrescriptionDetails from "../pages/PrescriptionDetails";
import ProtectedRoute from "../components/ProtectedRoute";
import Doctors from "../pages/Doctors";
import Departments from "../pages/Departments";
import Users from "../pages/Users";
import ChangePassword from "../pages/ChangePassword";
import Lab from "../pages/Lab";

function AppRoutes() {

    return (

        <HashRouter>

            <Routes>

            <Route path="/" element={<Login />} />
            <Route path="/change-password" element={<ProtectedRoute path="/change-password"><ChangePassword /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute path="/dashboard"><Dashboard /></ProtectedRoute>} />
            <Route path="/doctors" element={<ProtectedRoute path="/doctors"><Doctors /></ProtectedRoute>} />
            <Route path="/departments" element={<ProtectedRoute path="/departments"><Departments /></ProtectedRoute>} />
            <Route path="/appointments" element={<ProtectedRoute path="/appointments"><Appointments /></ProtectedRoute>} />
            <Route path="/prescription-details" element={<ProtectedRoute path="/prescription-details"><PrescriptionDetails /></ProtectedRoute>} />
            <Route path="/lab" element={<ProtectedRoute path="/lab"><Lab /></ProtectedRoute>} />
            <Route path="/medical-records" element={<ProtectedRoute path="/medical-records"><MedicalRecords /></ProtectedRoute>} />
            <Route path="/patients" element={<ProtectedRoute path="/patients"><Patients /></ProtectedRoute>} />
            <Route path="/prescriptions" element={<ProtectedRoute path="/prescriptions"><Prescriptions /></ProtectedRoute>} />
            <Route path="/billings" element={<ProtectedRoute path="/billings"><Billing /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute path="/users"><Users /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

        </HashRouter>
    );
}

export default AppRoutes;