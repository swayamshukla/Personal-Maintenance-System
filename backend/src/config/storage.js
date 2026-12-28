const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const env = require('./env');

if (env.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const sanitizeExtension = (originalName) => {
  const ext = path.extname(originalName || '').toLowerCase();
  return /^\.[a-z0-9]{1,10}$/.test(ext) ? ext : '';
};

const uploadBufferToCloudinary = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    stream.end(buffer);
  });

/**
 * Uploads a multer memory file to Cloudinary (if configured) or local disk.
 * Returns metadata stored in MongoDB.
 */
const saveFile = async (file, folder = 'general', resourceType = 'auto') => {
  if (env.cloudinary.enabled) {
    const result = await uploadBufferToCloudinary(file.buffer, {
      folder: `pms/${folder}`,
      resource_type: resourceType,
      use_filename: false,
      unique_filename: true,
    });
    return {
      storageProvider: 'cloudinary',
      storageKey: result.public_id,
      fileUrl: result.secure_url,
      resourceType: result.resource_type || resourceType,
    };
  }

  const targetDir = path.join(env.uploadsDir, folder);
  ensureDir(targetDir);

  const ext = sanitizeExtension(file.originalname);
  const fileName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const fullPath = path.join(targetDir, fileName);

  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    storageProvider: 'local',
    storageKey: path.posix.join(folder, fileName),
    fileUrl: '',
    resourceType,
  };
};

/**
 * Resolves a local storage key strictly inside env.uploadsDir to prevent path traversal.
 */
const resolveLocalPath = (storageKey) => {
  const resolved = path.resolve(env.uploadsDir, storageKey);
  const base = path.resolve(env.uploadsDir);
  if (!resolved.startsWith(base + path.sep)) {
    throw new Error('Invalid file path');
  }
  return resolved;
};

const deleteFile = async ({ storageProvider, storageKey, resourceType = 'image' }) => {
  if (!storageKey) return;
  try {
    if (storageProvider === 'cloudinary' && env.cloudinary.enabled) {
      await cloudinary.uploader.destroy(storageKey, {
        resource_type: resourceType === 'auto' ? 'raw' : resourceType,
      });
    } else if (storageProvider === 'local') {
      const filePath = resolveLocalPath(storageKey);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    }
  } catch (err) {
    console.warn(`Failed to delete stored file (${storageKey}):`, err.message);
  }
};

module.exports = {
  saveFile,
  deleteFile,
  resolveLocalPath,
  isCloudinaryEnabled: env.cloudinary.enabled,
};
