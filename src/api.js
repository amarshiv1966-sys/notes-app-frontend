import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
});

API.interceptors.request.use((req) => {
  const userInfo = localStorage.getItem("userInfo");

  if (userInfo) {
    try {
      const user = JSON.parse(userInfo);
      if (user?.token) {
        req.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {
      localStorage.removeItem("userInfo");
    }
  }

  return req;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("userInfo");
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export default API;