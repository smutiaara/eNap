
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const DEV_USER_ID = process.env.NEXT_PUBLIC_DEV_USER_ID;

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (DEV_USER_ID) headers.set("x-dev-user-id", DEV_USER_ID);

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
