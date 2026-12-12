
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const DEV_USER_ID = process.env.NEXT_PUBLIC_DEV_USER_ID;
const DEV_TENANT_ID = process.env.NEXT_PUBLIC_DEV_TENANT_ID;

// Sementara (sebelum login asli): endpoint /tenant/... pakai ID tenant, sisanya ID user.
export function devUserIdFor(path: string) {
  return path.startsWith("/tenant") ? DEV_TENANT_ID : DEV_USER_ID;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const devUserId = devUserIdFor(path);
  if (devUserId) headers.set("x-dev-user-id", devUserId);

  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Tidak bisa terhubung ke server. Coba lagi.");
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.message ?? "Terjadi kesalahan");
  return body as T;
}
