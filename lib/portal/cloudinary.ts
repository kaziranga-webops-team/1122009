// Server only: one signed image upload to the house's Cloudinary account.
import { createHash } from "node:crypto";

const MAX_BYTES = 8 * 1024 * 1024;

export class UploadError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** Checks the file and uploads it to `folder`; returns its https address. */
export async function uploadImage(file: unknown, folder: string): Promise<string> {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) throw new UploadError(503, "Image uploads are not set up on the server.");
  if (!(file instanceof Blob)) throw new UploadError(400, "Choose an image to upload.");
  if (!file.type.startsWith("image/")) throw new UploadError(400, "That file is not an image. Choose a JPG, PNG or WebP.");
  if (file.size > MAX_BYTES) throw new UploadError(400, "That image is over 8 MB. Choose a smaller one.");

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", key);
  body.append("timestamp", String(timestamp));
  body.append("folder", folder);
  body.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const data = (await res.json()) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) throw new UploadError(502, data.error?.message || "The image was not accepted. Try again.");
  return data.secure_url;
}
