import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

function AppLayout({ children, title, subtitle, actions }) {
    return (
        <div className="hms-app">
            <Navbar />
            <div className="hms-layout">
                <Sidebar />
                <main className="hms-main">
                    <div className="page-heading">
                        <div>
                            <h1>{title}</h1>
                            {subtitle && <p>{subtitle}</p>}
                        </div>
                        {actions && <div className="page-actions">{actions}</div>}
                    </div>
                    {children}
                </main>
            </div>
        </div>
    );
}

export default AppLayout;
