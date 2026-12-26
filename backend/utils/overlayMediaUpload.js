const { S3Client } = require('@aws-sdk/client-s3');
const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

/**
 * Uploads for the overlay builder: sponsor logos, images and short videos.
 *
 * Separate from uploadMiddleware because it needs a larger limit (video) and
 * sets the object's Content-Type. The shared middleware stores S3 objects as
 * application/octet-stream, which <img> tolerates but a <video> in OBS may not.
 */

const MAX_BYTES = 60 * 1024 * 1024;
const ALLOWED = /^(image\/(png|jpe?g|gif|webp|avif)|video\/(mp4|webm|quicktime))$/;
const EXT = /^\.(png|jpe?g|gif|webp|avif|mp4|webm|mov)$/i;

const keyFor = (file) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = EXT.test(ext) ? ext : '';
    return `overlay-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
};

let storage;
if (process.env.AWS_BUCKET_NAME) {
    const s3 = new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
    });
    storage = multerS3({
        s3,
        bucket: process.env.AWS_BUCKET_NAME,
        contentType: (req, file, cb) => cb(null, file.mimetype),
        metadata: (req, file, cb) => cb(null, { fieldName: file.fieldname }),
        key: (req, file, cb) => cb(null, `cricBid/uploads/${keyFor(file)}`),
    });
} else {
    const uploadDir = path.resolve(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    storage = multer.diskStorage({
        destination: (req, file, cb) => cb(null, uploadDir),
        filename: (req, file, cb) => cb(null, keyFor(file)),
    });
}

const overlayMediaUpload = multer({
    storage,
    limits: { fileSize: MAX_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
        if (ALLOWED.test(file.mimetype) && EXT.test(path.extname(file.originalname || ''))) return cb(null, true);
        const err = new Error('Only images (PNG, JPG, GIF, WebP) and videos (MP4, WebM, MOV) can be uploaded');
        err.status = 400;
        cb(err);
    },
});

module.exports = { overlayMediaUpload, OVERLAY_MAX_BYTES: MAX_BYTES };
