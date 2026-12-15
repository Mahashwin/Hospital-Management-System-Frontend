import axios from "axios";

const api = axios.create({
    baseURL: process.env.REACT_APP_API_URL
        || (process.env.NODE_ENV === "development" ? "http://localhost:8080" : "")
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    const publicAuthRequest = config.url?.startsWith("/auth/login")
        || config.url?.startsWith("/auth/roles");
    if (token && !publicAuthRequest) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            if (window.location.pathname !== "/") {
                window.location.replace("/");
            }
        }
        return Promise.reject(error);
    }
);

export default api;