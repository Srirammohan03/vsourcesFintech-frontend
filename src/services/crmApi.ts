import axios from "axios";
import { crmApiBaseUrl } from "./contentApi";

const crmApi = axios.create({
  baseURL: crmApiBaseUrl,
});

crmApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default crmApi;