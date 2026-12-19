import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../utils/AppError.js";

/**
 * Configure Cloudinary from environment variables if credentials are present.
 */
export function configureCloudinary() {
  const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
  } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  return true;
}

/**
 * Upload an in-memory image buffer to Cloudinary and return its URL and public_id.
 */
export async function uploadImageBuffer(buffer, folder = "ecoloop/listings") {
  if (!configureCloudinary()) {
    throw new AppError(
      "Cloudinary credentials are not configured in backend/.env.",
      500,
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(`Image upload failed: ${error.message}`, 502),
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.end(buffer);
  });
}

/**
 * Delete a previously uploaded Cloudinary asset by publicId (best-effort).
 */
export async function deleteCloudinaryImage(publicId) {
  if (!publicId || !configureCloudinary()) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn(`Cloudinary cleanup failed for ${publicId}:`, err.message);
  }
}

export { cloudinary };
