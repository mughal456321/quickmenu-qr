import { afterEach, describe, expect, it, vi } from "vitest";
import type { UploadSignature } from "@quickmenu/shared";
import { uploadImage } from "../uploads";

/** What the API returns when it has no Cloudinary keys (D-95). */
const fakeSignature: UploadSignature = {
  timestamp: 1_700_000_000,
  folder: "quickmenu/r1",
  signature: "fake-signature",
  apiKey: "fake-key",
  cloudName: "fake-cloud",
};

describe("image upload without a Cloudinary account (FR-09, D-95)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stores the file through the development media route", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ fileName: "abc.jpg", url: "/api/dev-media/abc.jpg" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const file = new File([new Uint8Array([1, 2, 3])], "dish.jpg", {
      type: "image/jpeg",
    });
    const result = await uploadImage(fakeSignature, file);

    expect(result).toEqual({
      publicId: "quickmenu/r1/abc.jpg",
      url: "/api/dev-media/abc.jpg",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/dev-media",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("surfaces a clear error when the development route rejects the file", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 413 })
    );

    const file = new File([new Uint8Array([1])], "huge.jpg", {
      type: "image/jpeg",
    });

    await expect(uploadImage(fakeSignature, file)).rejects.toThrow(
      /development media folder/
    );
  });
});
