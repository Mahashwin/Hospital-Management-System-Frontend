import api from "./api";

export const getLabTests = () => api.get("/lab/tests");
export const getAllLabTests = () => api.get("/lab/tests/all");
export const addLabTest = (test) => api.post("/lab/tests", test);
export const updateLabTest = (id, test) => api.put(`/lab/tests/${id}`, test);
export const prescribeLabTests = (order) => api.post("/lab/orders", order);
export const getLabOrders = () => api.get("/lab/orders");
export const getMyLabOrders = () => api.get("/lab/orders/my");
export const completeLabOrder = (id, report) => api.put(`/lab/orders/${id}/complete`, report);
export const completeLabOrderWithFile = (id, formData) =>
    api.post(`/lab/orders/${id}/complete-file`, formData);
export const updateCompletedLabReport = (id, formData) =>
    api.put(`/lab/orders/${id}/report`, formData);
export const getLabReportFile = (id) =>
    api.get(`/lab/orders/${id}/report-file`, { responseType: "blob" });
export const updateDoctorLabAction = (id, action) =>
    api.put(`/lab/orders/${id}/action`, { action });
