const { Readable } = require('stream');
const cloudinary = require('cloudinary').v2;

let configured = false;

function isCloudinaryEnabled() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function ensureConfigured() {
  if (!isCloudinaryEnabled()) {
    throw new Error('Cloudinary environment variables are not configured.');
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
}

function uploadBuffer(buffer, options = {}) {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    Readable.from(buffer).pipe(uploadStream);
  });
}

function buildResponsiveImageUrls(publicId, originalUrl) {
  ensureConfigured();
  const buildVariant = (width, quality) =>
    cloudinary.url(publicId, {
      secure: true,
      transformation: [
        { width, height: width, crop: 'limit' },
        { fetch_format: 'webp', quality },
      ],
    });

  return {
    original: originalUrl,
    thumbnail: buildVariant(400, 80),
    medium: buildVariant(800, 82),
    large: buildVariant(1600, 84),
  };
}

function getSignedDownloadUrl({ publicId, format = '', resourceType = 'image' }) {
  ensureConfigured();
  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 120,
  });
}

function parseCloudinaryUrl(url) {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
    return null;
  }
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/(image|video|raw)\/(?:upload|authenticated|private)\/(?:[^/]+\/)*?v\d+\/(.+)$/);
    if (!match) return null;
    const resourceType = match[1];
    let publicId = decodeURIComponent(match[2]);
    if (resourceType !== 'raw') {
      publicId = publicId.replace(/\.[^./]+$/, '');
    }
    return { resourceType, publicId };
  } catch {
    return null;
  }
}

async function deleteAsset({ url, publicId, resourceType } = {}) {
  if (!isCloudinaryEnabled()) return;
  ensureConfigured();

  let targetId = publicId;
  let targetType = resourceType || 'image';

  if (!targetId && url) {
    const parsed = parseCloudinaryUrl(url);
    if (!parsed) return;
    targetId = parsed.publicId;
    targetType = parsed.resourceType;
  }

  if (!targetId) return;

  try {
    await cloudinary.uploader.destroy(targetId, {
      resource_type: targetType,
      invalidate: true,
    });
  } catch (err) {
    console.warn(`[Cloudinary] Cleanup warning for ${targetId}:`, err.message);
  }
}

module.exports = {
  isCloudinaryEnabled,
  uploadBuffer,
  buildResponsiveImageUrls,
  getSignedDownloadUrl,
  parseCloudinaryUrl,
  deleteAsset,
};
