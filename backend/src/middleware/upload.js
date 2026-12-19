import multer from "multer";
import { AppError } from "../utils/AppError.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith("image/")) {
    return cb(null, true);
  }
  return cb(new AppError("Only image files are allowed.", 400));
};

export const uploadSingleImage = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter,
}).single("image");
