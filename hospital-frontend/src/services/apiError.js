export function getApiErrorMessage(error, fallback) {
    const responseData = error.response?.data;
    const rawMessage = typeof responseData === "string"
        ? responseData
        : responseData?.message || responseData?.error_description || responseData?.detail || responseData?.error;
    const serverMessage = typeof rawMessage === "string" || typeof rawMessage === "number"
        ? String(rawMessage)
        : Array.isArray(rawMessage)
            ? rawMessage.map((item) => item.message || String(item)).join(", ")
            : "";

    if (serverMessage) {
        return serverMessage
            .replace(/^\d{3}\s+[A-Z][A-Z_-]*(?:\s+[A-Z][A-Z_-]*)*\s+/, "")
            .replace(/^["']|["']$/g, "")
            .trim();
    }
    if (error.response?.status === 403) {
        return "The server denied this request. Check that your account has permission and is signed in.";
    }
    if (error.response?.status === 400 || error.response?.status === 422) {
        return "The server rejected the submitted data. Check the required fields and values.";
    }
    if (!error.response) {
        return "Could not reach the backend. Check that it is running and REACT_APP_API_URL is correct.";
    }
    return `${fallback} (HTTP ${error.response.status})`;
}
