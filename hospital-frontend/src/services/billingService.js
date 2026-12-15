import api from "./api";

export const getBillings = () => {
    return api.get("/billings");
};

export const getMyBillings = () => {
    return api.get("/billings/my");
};

export const addBilling = (billing) => {
    return api.post("/billings", billing);
};

export const updateBilling = (id, billing) => {
    return api.put(`/billings/${id}`, billing);
};

export const deleteBilling = (id) => {
    return api.delete(`/billings/${id}`);
};