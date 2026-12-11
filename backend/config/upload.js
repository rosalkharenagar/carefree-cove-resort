const fs = require('fs');
const path = require('path');
const multer = require('multer');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createStorage(subfolder) {
  if (process.env.VERCEL) {
    return multer.memoryStorage();
  }
  const targetDir = path.join(__dirname, '..', 'uploads', subfolder);
  ensureDir(targetDir);

  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeBase = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeBase}${ext}`);
    },
  });
}

function fileToStoredUrl(file, subfolder) {
  if (!file) return null;
  if (file.buffer) {
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }
  return `/uploads/${subfolder}/${file.filename}`;
}

const imageFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, and WEBP images are allowed.'));
  }
};

const proofFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, WEBP, or PDF files are allowed for payment proof.'));
  }
};

const uploadAccommodationImages = multer({
  storage: createStorage('accommodations'),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadPaymentProof = multer({
  storage: createStorage('payments'),
  fileFilter: proofFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = {
  uploadAccommodationImages,
  uploadPaymentProof,
  fileToStoredUrl,
};
