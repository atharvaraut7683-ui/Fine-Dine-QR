const { cloudinary, configureCloudinary } = require('../config/cloudinary');

async function uploadImageBuffer(buffer, mimetype, folder = 'dineqr') {
  const isConfigured = configureCloudinary();

  if (isConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error) return reject(error);
          return resolve({
            url: result.secure_url,
            publicId: result.public_id,
            provider: 'cloudinary',
          });
        }
      );
      stream.end(buffer);
    });
  }

  // Fallback for local/test environments without Cloudinary credentials configured
  if (process.env.NODE_ENV === 'production') {
    const err = new Error('Cloudinary credentials are not configured on the server');
    err.statusCode = 500;
    throw err;
  }

  const base64 = buffer.toString('base64');
  return {
    url: `data:${mimetype};base64,${base64}`,
    publicId: null,
    provider: 'dev-data-uri',
  };
}

module.exports = {
  uploadImageBuffer,
};
