import express from "express";
import multer from "multer";
import requireUser from "#middleware/requireUser";
import { isStorageConfigured, uploadImage } from "#utils/storage";

const router = express.Router();
export default router;

const MAX_IMAGE_SIZE_IN_MEGABYTES = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_IN_MEGABYTES * 1024 * 1024 },
  fileFilter: (req, file, accept) => accept(null, ALLOWED_TYPES.includes(file.mimetype)),
});

router.post("/", requireUser, requireStorage, receiveImage, async (req, res) => {
  const url = await uploadImage(req.file);
  res.status(201).send({ url });
});

function requireStorage(req, res, next) {
  if (!isStorageConfigured()) return res.status(503).send("Image upload is not set up yet.");
  next();
}

function receiveImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error?.code === "LIMIT_FILE_SIZE") {
      return res.status(400).send(`Images must be ${MAX_IMAGE_SIZE_IN_MEGABYTES} MB or smaller.`);
    }
    if (error instanceof multer.MulterError) return res.status(400).send(error.message);
    if (error) return next(error);

    if (!req.file || !hasImageSignature(req.file)) {
      return res.status(400).send('Attach a JPG or PNG image in the "image" field.');
    }
    next();
  });
}

function hasImageSignature({ buffer, mimetype }) {
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  return mimetype === "image/png" ? isPng : isJpeg;
}
