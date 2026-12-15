import api from "./api";

export const getMedicalRecords = () => {
    return api.get("/medical-records");
};

export const getMyMedicalRecords = () => {
    return api.get("/medical-records/my");
};

export const addMedicalRecord = (record) => {
    return api.post("/medical-records", record);
};

export const updateMedicalRecord = (id, record) => {
    return api.put(`/medical-records/${id}`, record);
};

export const deleteMedicalRecord = (id) => {
    return api.delete(`/medical-records/${id}`);
};