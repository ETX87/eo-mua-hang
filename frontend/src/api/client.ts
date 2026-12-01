import { laMau, traMau } from "../gd/mau/mau";
/** v0.116: dang nhap xong quay lai dung trang dang mo (link tu App Nhiem vu /eo/:id). */
export function dangNhapUrl(): string {
  const p = window.location.pathname + window.location.search;
  return p && p !== "/" ? `/api/auth/login?next=${encodeURIComponent(p)}` : "/api/auth/login";
}

export class ApiError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`API ${status}`);
  }
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  // v0.177 che do du lieu mau (?mau=1, chi may phat trien / ban xem thu) - gd/mau/mau.ts
  if (laMau()) {
    const m = traMau(method, path);
    if (m !== undefined) return structuredClone(m) as T;
  }
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });
  if (res.status === 401) {
    if (!laMau()) window.location.href = dangNhapUrl();
    throw new ApiError(401, null);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

// Upload binary tho (file dinh kem) voi Content-Type la mime that (khong phai multipart/form-data)
// - backend doc truc tiep qua c.req.arrayBuffer().
async function postBinary<T>(path: string, bytes: ArrayBuffer, contentType: string): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: bytes,
    credentials: "include",
  });
  if (res.status === 401) {
    window.location.href = dangNhapUrl();
    throw new ApiError(401, null);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export const api = {
  get: <T>(p: string) => req<T>("GET", p),
  post: <T>(p: string, b?: unknown) => req<T>("POST", p, b),
  patch: <T>(p: string, b?: unknown) => req<T>("PATCH", p, b),
  put: <T>(p: string, b?: unknown) => req<T>("PUT", p, b),
  del: <T>(p: string, b?: unknown) => req<T>("DELETE", p, b),
  postBinary,
};
