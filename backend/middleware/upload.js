const fs = require("fs");
const path = require("path");
const multer = require("multer");

const qrUploadDir = path.join(__dirname, "..", "uploads", "qr");
fs.mkdirSync(qrUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, qrUploadDir),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    cb(null, `${req.user._id}-payment-qr-${Date.now()}${extension}`);
  },
});

function fileFilter(_req, file, cb) {
  if (!file.mimetype.startsWith("image/")) {
    return cb(new Error("Only image files are allowed"));
  }
  return cb(null, true);
}

const uploadPaymentQr = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

module.exports = { uploadPaymentQr };
