import api from "./api";

export const getPrescriptionDetails = () => {
    return api.get("/prescription-details");
};

export const getMyPrescriptionDetails = () => {
    return api.get("/prescription-details/my");
};

export const addPrescriptionDetail = (detail) => {
    return api.post("/prescription-details", detail);
};

export const updatePrescriptionDetail = (id, detail) => {
    return api.put(`/prescription-details/${id}`, detail);
};

export const deletePrescriptionDetail = (id) => {
    return api.delete(`/prescription-details/${id}`);
};
