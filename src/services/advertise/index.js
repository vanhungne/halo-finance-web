import axios from "axios";
import { instance } from "../instance";
import { apiBaseURL } from "../auth/session.js";

const publicAdvertiseClient = axios.create({
  baseURL: apiBaseURL,
  timeout: 10_000,
});

export const getWebPopupAdsApi = async ({ locale = "vi-VN", signal } = {}) => {
  const response = await publicAdvertiseClient.get("/advertise/show-ads", {
    signal,
    params: { placement: "WebPopup" },
    headers: { "Accept-Language": locale },
  });
  const body = response?.data;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  return [];
};

export const trackAdvertiseClickApi = async (id) => {
  if (!id) return null;
  try {
    const response = await publicAdvertiseClient.patch("/advertise/click-count", null, {
      params: { id },
    });
    return response?.data ?? null;
  } catch {
    return null;
  }
};

export const createAdvertiseApi = async (data) => {
  const response = await instance.post("/advertise", data);
  return response.data;
};

export const uploadAdvertiseImageApi = async (file, { signal } = {}) => {
  const formData = new FormData();
  formData.append("imageFile", file);
  const response = await instance.post("/advertise/upload-image", formData, {
    signal,
    timeout: 30_000,
  });
  return response.data;
};

export const updateAdvertiseApi = async (id, data) => {
  const response = await instance.put(`/advertise/${id}`, data);
  return response.data;
};

export const getListAdvertiseApi = async (query, { signal } = {}) => {
  const response = await instance.get("/advertise", { signal, timeout: 20_000, params: query });
  return response.data;
};

export const deleteAdvertiseApi = async (id) => {
  const response = await instance.delete(`/advertise/${id}`);
  return response.data;
};

export const changeStatusAdvertiseApi = async (params) => {
  const response = await instance.patch(`/advertise/change-status`, params);
  return response.data;
};
