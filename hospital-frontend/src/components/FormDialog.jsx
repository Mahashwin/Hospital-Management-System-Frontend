import { FaTimes } from "react-icons/fa";

function FormDialog({ title, description, onClose, onSubmit, submitLabel, submitting = false, error, children }) {
    const handleSubmit = (event) => {
        const blankRequiredField = Array.from(
            event.currentTarget.querySelectorAll("input[required], textarea[required]")
        ).find((field) => !field.value.trim());

        if (blankRequiredField) {
            blankRequiredField.setCustomValidity("This field cannot be blank.");
            blankRequiredField.reportValidity();
            return;
        }

        onSubmit(event);
    };

    return (
        <div className="hms-dialog-overlay" onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
        }}>
            <section className="hms-dialog" role="dialog" aria-modal="true" aria-labelledby="form-dialog-title">
                <form className="hms-dialog-form" onSubmit={handleSubmit}
                    onInput={(event) => event.target.setCustomValidity("")}>
                    <header className="hms-dialog-header">
                        <div>
                            <h2 id="form-dialog-title">{title}</h2>
                            {description && <p>{description}</p>}
                        </div>
                        <button type="button" className="hms-dialog-close" onClick={onClose} aria-label="Close dialog">
                            <FaTimes />
                        </button>
                    </header>
                    <div className="hms-dialog-body">
                        {error && <div className="alert alert-danger" role="alert">{error}</div>}
                        {children}
                    </div>
                    <footer className="hms-dialog-footer">
                        <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? "Saving..." : submitLabel}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}

export default FormDialog;
