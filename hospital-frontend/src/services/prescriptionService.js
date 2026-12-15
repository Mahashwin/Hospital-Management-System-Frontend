import api from "./api";

export const getPrescriptions = () => {
    return api.get("/prescriptions");
};

export const getMyPrescriptions = () => {
    return api.get("/prescriptions/my");
};

export const addPrescription = (prescription) => {
    return api.post("/prescriptions", prescription);
};

export const addPrescriptionWithMedicines = (prescription) => {
    return api.post("/prescriptions/with-medicines", prescription);
};

export const updatePrescription = (id, prescription) => {
    return api.put(`/prescriptions/${id}`, prescription);
};

export const updatePrescriptionWithMedicines = (id, prescription) => {
    return api.put(`/prescriptions/${id}/with-medicines`, prescription);
};

export const deletePrescription = (id) => {
    return api.delete(`/prescriptions/${id}`);
};