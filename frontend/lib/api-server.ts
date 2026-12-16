import { cookies } from "next/headers";
import { devUserIdFor } from "./api";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

export async function apiServer<T>(path: string): Promise<ApiResult<T>> {
  const headers = new Headers();
  const devUserId = devUserIdFor(path);
  if (devUserId) headers.set("x-dev-user-id", devUserId);
  if (path === "/users/me" || (path.startsWith("/transactions") && !path.startsWith("/transactions/quote"))
    || path.startsWith("/tenant/")) {
    const session = (await cookies()).get("enap_session");
    if (session) headers.set("cookie", `enap_session=${session.value}`);
  }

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
