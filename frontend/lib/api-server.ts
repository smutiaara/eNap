
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

const DEV_USER_ID = process.env.NEXT_PUBLIC_DEV_USER_ID;

export async function apiServer<T>(path: string): Promise<ApiResult<T>> {
  const headers = new Headers();
  if (DEV_USER_ID) headers.set("x-dev-user-id", DEV_USER_ID);

  try {
    const res = await fetch(`${process.env.BACKEND_URL}/api${path}`, { headers });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, message: body.message ?? "Terjadi kesalahan" };
    }
    return { ok: true, data: body as T };
  } catch {
    return { ok: false, status: 0, message: "Backend tidak bisa dihubungi" };
  }
}
