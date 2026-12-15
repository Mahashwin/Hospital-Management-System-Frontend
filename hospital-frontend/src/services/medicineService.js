import api from "./api";

export const getMedicines = () => api.get("/medicines");
export const getAllMedicines = () => api.get("/medicines/all");
export const addMedicine = (medicine) => api.post("/medicines", medicine);
export const updateMedicine = (id, medicine) => api.put(`/medicines/${id}`, medicine);
