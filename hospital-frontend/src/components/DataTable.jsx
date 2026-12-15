function DataTable({ columns, rows, rowKey, emptyMessage = "No records found." }) {
    return (
        <div className="table-card">
            <div className="table-responsive">
                <table className="table hms-table align-middle mb-0">
                    <thead>
                        <tr>
                            {columns.map((column) => (
                                <th key={column.key}>{column.label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.length === 0 ? (
                            <tr>
                                <td className="empty-state" colSpan={columns.length}>
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            rows.map((row, index) => (
                                <tr key={typeof rowKey === "function" ? rowKey(row) : row[rowKey] ?? index}>
                                    {columns.map((column) => (
                                        <td key={column.key}>
                                            {column.render ? column.render(row) : row[column.key]}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default DataTable;
