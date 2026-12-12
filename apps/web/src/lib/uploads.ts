import type { UploadSignature } from "@quickmenu/shared";

export interface UploadedImage {
  publicId: string;
  url: string;
}

/**
 * Direct browser-to-Cloudinary upload (FR-09). The API only signs the request,
 * so image bytes never pass through our server.
 *
 * Without Cloudinary keys the API returns a `fake-cloud` signature because
 * there is no account to sign for. A made-up Cloudinary URL never loads, so the
 * photo showed the first-letter fallback; development instead posts the file to
 * `/api/dev-media`, which stores it on disk and serves it from the web origin
 * (D-95). Production always uses the real Cloudinary account.
 */
export async function uploadImage(
  signature: UploadSignature,
  file: File
): Promise<UploadedImage> {
  if (signature.cloudName === "fake-cloud") {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/api/dev-media", { method: "POST", body });
    if (!response.ok) {
      throw new Error("The photo could not be stored in the development media folder.");
    }
    const result = (await response.json()) as { fileName?: string; url?: string };
    if (!result.fileName || !result.url) {
      throw new Error("The development media route returned an unexpected response.");
    }
    return {
      publicId: `${signature.folder}/${result.fileName}`,
      url: result.url,
    };
  }

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signature.apiKey);
  body.append("timestamp", String(signature.timestamp));
  body.append("folder", signature.folder);
  body.append("signature", signature.signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
    { method: "POST", body }
  );
  if (!response.ok) {
    throw new Error("The photo upload was rejected by Cloudinary.");
  }
  const result = (await response.json()) as {
    public_id?: string;
    secure_url?: string;
  };
  if (!result.public_id || !result.secure_url) {
    throw new Error("Cloudinary returned an unexpected response.");
  }
  return { publicId: result.public_id, url: result.secure_url };
}
