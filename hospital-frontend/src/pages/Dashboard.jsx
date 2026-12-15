import { useEffect, useState } from "react";
import { getDashboardData } from "../services/dashboardService";
import { getBillings } from "../services/billingService";
import AppLayout from "../components/AppLayout";
import { FaUserMd, FaUsers, FaCalendarCheck, FaMoneyBillAlt } from "react-icons/fa";

function Dashboard() {

    const [data, setData] = useState({});
    const [dailyRevenue, setDailyRevenue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([getDashboardData(), getBillings()])
            .then(([dashboardResponse, billingResponse]) => {
                setData(dashboardResponse.data || {});

                const billings = billingResponse.data || [];
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const revenueByDate = {};
                for (let offset = 6; offset >= 0; offset -= 1) {
                    const date = new Date(today);
                    date.setDate(today.getDate() - offset);
                    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                    revenueByDate[key] = 0;
                }

                billings.forEach((billing) => {
                    if (String(billing.paymentStatus || "").toUpperCase() !== "PAID" || !billing.paymentDate) return;
                    const key = String(billing.paymentDate).slice(0, 10);
                    if (Object.prototype.hasOwnProperty.call(revenueByDate, key)) {
                        revenueByDate[key] += Number(billing.amount || 0);
                    }
                });

                setDailyRevenue(Object.entries(revenueByDate).map(([date, amount]) => ({
                    date,
                    label: new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short"
                    }),
                    amount
                })));
            })
            .catch(() => setError("Dashboard data could not be loaded."))
            .finally(() => setLoading(false));
    }, []);

    const maxDailyRevenue = Math.max(...dailyRevenue.map((item) => item.amount), 1);
    const weekRevenue = dailyRevenue.reduce((total, item) => total + item.amount, 0);

    return (

        <AppLayout title="Dashboard" subtitle="Overview of today's hospital operations">
            {error && <div className="error-alert">{error}</div>}
            {loading ? <div className="loading-state">Loading dashboard...</div> : (
                <>
                    <div className="stat-grid">
                        <div className="stat-card"><div className="stat-icon"><FaUserMd /></div><div><h3>{data.totalDoctors ?? 0}</h3><p>Total Doctors</p></div></div>
                        <div className="stat-card"><div className="stat-icon"><FaUsers /></div><div><h3>{data.totalPatients ?? 0}</h3><p>Total Patients</p></div></div>
                        <div className="stat-card"><div className="stat-icon"><FaCalendarCheck /></div><div><h3>{data.totalAppointments ?? 0}</h3><p>Appointments</p></div></div>
                        <div className="stat-card"><div className="stat-icon"><FaMoneyBillAlt /></div><div><h3>₹{Number(data.totalRevenue || 0).toLocaleString("en-IN")}</h3><p>Total Revenue</p></div></div>
                    </div>

                    <section className="revenue-chart-card" aria-labelledby="daily-revenue-title">
                        <div className="revenue-chart-header">
                            <div>
                                <h2 id="daily-revenue-title">Daily Revenue</h2>
                                <p>Paid bills over the last 7 days</p>
                            </div>
                            <div className="revenue-chart-total">
                                <span>7-day total</span>
                                <strong>₹{weekRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                            </div>
                        </div>
                        <div className="revenue-chart" role="img" aria-label="Bar chart of daily paid revenue for the last 7 days">
                            {dailyRevenue.map((item) => (
                                <div className="revenue-chart-column" key={item.date}>
                                    <div className="revenue-chart-value">
                                        ₹{item.amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                                    </div>
                                    <div className="revenue-chart-track">
                                        <div
                                            className="revenue-chart-bar"
                                            style={{ height: `${item.amount === 0 ? 2 : (item.amount / maxDailyRevenue) * 100}%` }}
                                            title={`${item.label}: ₹${item.amount.toLocaleString("en-IN")}`}
                                        />
                                    </div>
                                    <span className="revenue-chart-label">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </>
            )}
        </AppLayout>
    );
}

export default Dashboard;