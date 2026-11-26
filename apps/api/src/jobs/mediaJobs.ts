import { logger } from "../logger";
import * as menuItems from "../repositories/menuItems";

/**
 * `media.cleanup`: daily (08A Part F.2).
 *
 * Deleting Cloudinary assets is destructive and this version cannot tell a live
 * asset from an orphan, so the job only reports the volume it would look at.
 * Deletion needs the Cloudinary Admin API and a grace period; see
 * docs/INTEGRATIONS.md and DECISIONS.md.
 */
export async function cleanupMedia(): Promise<{ referencedImages: number }> {
  const referencedImages = await menuItems.countAllImages();
  logger.info(
    { referencedImages },
    "media cleanup is log-only: no Cloudinary asset is deleted in this version"
  );
  return { referencedImages };
}
