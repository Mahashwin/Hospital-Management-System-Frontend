import api from "./api";

export const getAppointments = () => {
    return api.get("/appointments");
};

export const getMyAppointments = () => {
    return api.get("/appointments/my");
};

export const addAppointment = (appointment) => {
    return api.post("/appointments", appointment);
};

export const updateAppointment = (id, appointment) => {
    return api.put(`/appointments/${id}`, appointment);
};

export const approveAppointment = (id) => {
    return api.post(`/appointments/${id}/approve`);
};

export const deleteAppointment = (id) => {
    return api.delete(`/appointments/${id}`);
};