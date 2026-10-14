import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { mediaProvidersStatus, uploadHostedMedia } from "@/lib/media-storage";

const originalEnv = { ...process.env };
let tempDir = "";

afterEach(async () => {
  process.env = { ...originalEnv };
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
    tempDir = "";
  }
});

describe("DirectAdmin media storage", () => {
  it("stores product images on DirectAdmin media storage when configured", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "mrc-directadmin-media-"));
    process.env.DIRECTADMIN_MEDIA_DIR = tempDir;
    process.env.DIRECTADMIN_MEDIA_PUBLIC_URL = "/uploads";
    process.env.PRODUCT_IMAGE_PROVIDER = "directadmin";
    delete process.env.CLOUDINARY_URL;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    const file = {
      name: "Camera Shot.png",
      type: "image/png",
      size: 3,
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer
    } as File;
    const asset = await uploadHostedMedia(file, {
      kind: "image",
      ownerType: "product",
      ownerId: "Product 123",
      metadata: { source: "test" }
    });

    expect(mediaProvidersStatus().directadmin).toBe(true);
    expect(asset?.provider).toBe("directadmin");
    expect(asset?.url).toMatch(/^\/uploads\/product\/product-123\//);
    expect(asset?.thumbnailUrl).toBe(asset?.url);
    expect(asset?.metadata).not.toHaveProperty("diskPath");

    const saved = await readFile(
      path.join(tempDir, asset?.providerAssetId ?? "")
    );
    expect([...saved]).toEqual([1, 2, 3]);
  });
});
