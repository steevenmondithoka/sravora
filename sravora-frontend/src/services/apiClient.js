const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const NO_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/verify-login-otp",
  "/auth/resend-login-otp",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
]);

let accessToken = null;
let refreshPromise = null;
let sessionExpiredHandler = null;

export class ApiClientError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.userMessage = message;
    this.errors = errors;
  }
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function onSessionExpired(handler) {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = null;
    }
  };
}

function shouldAttemptRefresh(path) {
  const cleanPath = (path.startsWith("/") ? path : `/${path}`).split("?")[0];
  return !NO_REFRESH_PATHS.has(cleanPath);
}

export async function refreshAuthSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          if (res.status === 401 || res.status === 403) {
            setAccessToken(null);
            sessionExpiredHandler?.();
          }
          return null;
        }
        setAccessToken(json.data?.accessToken || null);
        return json.data || null;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(
  path,
  { method = "GET", body, isFormData = false, skipRefresh = false } = {},
) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE}${normalizedPath}`;
  const headers = { Accept: "application/json" };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: "include",
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiClientError(
      0,
      "Unable to reach the server. Please check your connection and try again.",
    );
  }

  if (
    response.status === 401 &&
    !skipRefresh &&
    shouldAttemptRefresh(normalizedPath)
  ) {
    const refreshed = await refreshAuthSession();
    if (refreshed?.accessToken) {
      return apiRequest(path, {
        method,
        body,
        isFormData,
        skipRefresh: true,
      });
    }
  }

  const json = await response.json().catch(() => null);

  if (!response.ok || json?.success === false) {
    throw new ApiClientError(
      response.status,
      json?.message || "Something went wrong. Please try again.",
      json?.errors || [],
    );
  }

  return json;
}

export async function apiFetchBlob(path, { skipRefresh = false } = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE}${normalizedPath}`;
  const headers = {};

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method: "GET",
      credentials: "include",
      headers,
    });
  } catch {
    throw new ApiClientError(
      0,
      "Unable to reach the server. Please check your connection and try again.",
    );
  }

  if (response.status === 401 && !skipRefresh) {
    const refreshed = await refreshAuthSession();
    if (refreshed?.accessToken) {
      return apiFetchBlob(path, { skipRefresh: true });
    }
  }

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new ApiClientError(
      response.status,
      json?.message || "Unable to fetch document.",
      json?.errors || [],
    );
  }

  return response.blob();
}

export { API_BASE };
