import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import type { ApiError, ApiSuccess } from "@/types/api";
import { useAuthStore } from "@/store/auth-store";

const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken() {
  const { data } = await axios.post<ApiSuccess<{ user: unknown; accessToken: string }>>(
    `${baseURL}/auth/refresh`,
    {},
    { withCredentials: true },
  );
  const token = data.data.accessToken;
  useAuthStore.getState().setSession(data.data.user as never, token);
  return token;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && original && !original._retry && !original.url?.includes("/auth/")) {
      original._retry = true;
      try {
        refreshing = refreshing || refreshAccessToken();
        const token = await refreshing;
        refreshing = null;
        if (token) {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        }
      } catch {
        refreshing = null;
        useAuthStore.getState().clear();
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(err: unknown) {
  const ax = err as AxiosError<ApiError>;
  return ax.response?.data?.message || ax.message || "Something went wrong";
}

export async function getData<T>(url: string, params?: object) {
  const { data } = await api.get<ApiSuccess<T>>(url, { params });
  return data;
}

export async function mutateData<T>(method: "post" | "patch" | "delete", url: string, body?: object) {
  const { data } = await api[method]<ApiSuccess<T>>(url, body);
  return data;
}
