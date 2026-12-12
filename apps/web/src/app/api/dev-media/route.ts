import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

/**
 * Development-only stand-in for Cloudinary (D-95).
 *
 * When the API has no Cloudinary keys it hands the browser a `fake-cloud`
 * signature, so there is nothing to upload to. Before this route existed the
 * browser saved a URL on `res.cloudinary.com/fake/...` that never resolves, and
 * every photo rendered as the first-letter fallback. In development the file is
 * stored on disk and served from the web origin instead; production keeps the
 * direct browser-to-Cloudinary path and never touches this route.
 */
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "A file field is required." }, { status: 400 });
  }

  const extension = EXTENSIONS[file.type];
  if (!extension) {
    return Response.json({ error: "Only JPEG, PNG, WebP, GIF or AVIF images are accepted." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "The image must be 8 MB or smaller." }, { status: 413 });
  }

  const fileName = `${randomUUID()}.${extension}`;
  const directory = path.join(process.cwd(), ".dev-media");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, fileName), new Uint8Array(await file.arrayBuffer()));

  return Response.json({ fileName, url: `/api/dev-media/${fileName}` });
}
