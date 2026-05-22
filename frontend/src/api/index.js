import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 180000,
});

// attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// redirect on 401
api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export const authAPI = {
  login: (username) => api.post("/auth/login", { username }),
  getMe: () => api.get("/auth/me"),
};

export const jdAPI = {
  list: () => api.get("/jds"),
  create: (data) => api.post("/jds", data),
  update: (id, data) => api.put(`/jds/${id}`, data),
  delete: (id) => api.delete(`/jds/${id}`),
};

export const screeningAPI = {
  create: (formData) =>
    api.post("/screenings", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  list: () => api.get("/screenings"),
  get: (id) => api.get(`/screenings/${id}`),
  previewUrl: (filename) => `/api/screenings/files/${filename}`,
};

export const evaluationAPI = {
  create: (data) => api.post("/evaluations", data),
  list: () => api.get("/evaluations"),
  get: (id) => api.get(`/evaluations/${id}`),
};

export const configAPI = {
  get: () => api.get("/config/model"),
  update: (data) => api.put("/config/model", data),
};

export const promptAPI = {
  list: (scenario) => api.get("/prompts", { params: { scenario } }),
  create: (data) => api.post("/prompts", data),
  update: (id, data) => api.put(`/prompts/${id}`, data),
  delete: (id) => api.delete(`/prompts/${id}`),
  activate: (id) => api.post(`/prompts/${id}/activate`),
  clone: (id) => api.post(`/prompts/${id}/clone`),
};

export default api;
