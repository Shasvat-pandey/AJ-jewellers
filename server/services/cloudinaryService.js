const cloudinary = require('cloudinary').v2;

let configured = false;

function cleanEnv(val) {
  return String(val || '').trim().replace(/^['"]|['"]$/g, '');
}

function isCloudinaryEnabled() {
  return Boolean(
    cleanEnv(process.env.CLOUDINARY_CLOUD_NAME) &&
      cleanEnv(process.env.CLOUDINARY_API_KEY) &&
      cleanEnv(process.env.CLOUDINARY_API_SECRET)
  );
}

function ensureConfigured() {
  if (!isCloudinaryEnabled()) {
    throw new Error('Cloudinary environment variables are not configured.');
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: cleanEnv(process.env.CLOUDINARY_CLOUD_NAME),
      api_key: cleanEnv(process.env.CLOUDINARY_API_KEY),
      api_secret: cleanEnv(process.env.CLOUDINARY_API_SECRET),
      secure: true,
    });
    configured = true;
  }
}

function uploadBuffer(buffer, options = {}) {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      const msg = err?.message || err?.error?.message || 'Cloudinary upload failed';
      console.error('[Cloudinary] Upload error:', msg);
      const wrapped = new Error(`Cloud media upload failed: ${msg}`);
      wrapped.statusCode = 502;
      wrapped.status = 502;
      reject(wrapped);
    };

    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return fail(error);
      if (settled) return;
      settled = true;
      resolve(result);
    });
    uploadStream.on('error', fail);
    uploadStream.end(buffer);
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
