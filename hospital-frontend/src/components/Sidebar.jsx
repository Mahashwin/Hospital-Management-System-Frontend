import { NavLink } from "react-router-dom";
import { FaChartLine, FaUserMd, FaUsers, FaCalendarCheck, FaPrescriptionBottleAlt, FaFileInvoiceDollar, FaNotesMedical, FaCapsules, FaHospital, FaUserCog, FaFlask } from "react-icons/fa";
import { canAccessModule, getAuthenticatedUser } from "../services/authServices";

function Sidebar() {
    const role = getAuthenticatedUser().role;
    const items = [
        { path: "/dashboard", label: "Dashboard", icon: <FaChartLine /> },
        { path: "/departments", label: "Departments", icon: <FaHospital /> },
        { path: "/doctors", label: "Doctors", icon: <FaUserMd /> },
        { path: "/patients", label: "Patients", icon: <FaUsers /> },
        { path: "/appointments", label: "Appointments", icon: <FaCalendarCheck /> },
        { path: "/prescriptions", label: role === "patient" ? "My Prescriptions" : "Prescriptions", icon: <FaPrescriptionBottleAlt /> },
        { path: "/prescription-details", label: role === "patient" ? "Prescribed Medicines" : "Medicine Details", icon: <FaCapsules /> },
        { path: "/lab", label: role === "patient" ? "My Lab Reports" : "Lab", icon: <FaFlask /> },
        { path: "/billings", label: role === "patient" ? "My Bills" : "Billing", icon: <FaFileInvoiceDollar /> },
        { path: "/medical-records", label: role === "patient" ? "My Medical Records" : "Medical Records", icon: <FaNotesMedical /> },
        { path: "/users", label: "User Accounts", icon: <FaUserCog /> }
    ];

    return (
        <div className="hms-sidebar">
            <div className="sidebar-label">MAIN MENU</div>
            <ul className="nav flex-column">
                {items.filter((item) => canAccessModule(role, item.path)).map((item) => (
                    <li className="nav-item mb-2" key={item.path}>
                        <NavLink className="nav-link" to={item.path} aria-label={item.label} title={item.label}>
                            {item.icon}<span className="link-text">{item.label}</span>
                        </NavLink>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default Sidebar;