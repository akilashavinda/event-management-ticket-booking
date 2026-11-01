const apiOrigin = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

export function apiFetch(path, options = {}) {
    const token = localStorage.getItem("authToken");
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(`${apiOrigin}${path.startsWith("/") ? path : `/${path}`}`, { ...options, headers });
}
