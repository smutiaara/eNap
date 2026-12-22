import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../utils/AppError.js";

function configure() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.error("❌ CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET belum diisi di backend/.env");
    throw new AppError(500, "Penyimpanan gambar belum dikonfigurasi di server");
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadImage(buffer: Buffer, folder: string): Promise<string> {
  return (await uploadImageAsset(buffer, folder)).secure_url;
}

export function removeImage(publicId: string) {
  return cloudinary.uploader.destroy(publicId);
}

export function uploadImageAsset(buffer: Buffer, folder: string): Promise<{ secure_url: string; public_id: string }> {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error || !result) {
          console.error("❌ Upload Cloudinary gagal:", error?.message ?? error);
          return reject(new AppError(502, "Upload gambar gagal, coba lagi beberapa saat"));
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

const TEST_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";

function describeError(err: unknown) {
  const e = err as { message?: string; http_code?: number; error?: { message?: string; http_code?: number } };
  const message = e?.error?.message ?? e?.message ?? String(err);
  const code = e?.error?.http_code ?? e?.http_code;
  return code ? `${code} - ${message}` : message;
}

export async function checkCloudinary() {
  try {
    configure();
  } catch {
    return { ok: false, config: "CLOUDINARY_* di backend/.env belum lengkap", ping: "dilewati", upload: "dilewati" };
  }

  let ping = "ok";
  try {
    await cloudinary.api.ping();
  } catch (err) {
    ping = `gagal: ${describeError(err)}`;
  }

  let upload = "ok";
  try {
    const result = await cloudinary.uploader.upload(TEST_PIXEL, { folder: "enap/health-check" });
    await cloudinary.uploader.destroy(result.public_id);
  } catch (err) {
    upload = `gagal: ${describeError(err)}`;
  }

  let rawUpload: Record<string, unknown> | undefined;
  if (upload !== "ok") {
    try {
      const timestamp = Math.round(Date.now() / 1000);
      const folder = "enap/health-check";
      const signature = cloudinary.utils.api_sign_request(
        { folder, timestamp },
        process.env.CLOUDINARY_API_SECRET as string,
      );
      const form = new FormData();
      form.append("file", TEST_PIXEL);
      form.append("folder", folder);
      form.append("timestamp", String(timestamp));
      form.append("api_key", process.env.CLOUDINARY_API_KEY as string);
      form.append("signature", signature);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: "POST", body: form },
      );
      const body = await res.text();
      rawUpload = {
        status: res.status,
        cldError: res.headers.get("x-cld-error"),
        server: res.headers.get("server"),
        contentType: res.headers.get("content-type"),
        body: body.slice(0, 300),
      };
      if (res.ok) {
        const json = JSON.parse(body) as { public_id?: string };
        if (json.public_id) await cloudinary.uploader.destroy(json.public_id);
      }
    } catch (err) {
      rawUpload = { error: describeError(err) };
    }
  }

  return {
    ok: ping === "ok" && upload === "ok",
    config: "ok",
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    ping,
    upload,
    rawUpload,
  };
}
