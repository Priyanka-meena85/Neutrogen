import crypto from 'crypto';

// CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
export async function uploadBufferToCloudinary(buffer, filename) {
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(process.env.CLOUDINARY_URL || '');
  if (!m) throw new Error('CLOUDINARY_URL is malformed');
  const [, apiKey, apiSecret, cloudName] = m;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = 'neutrazine';
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');
  const form = new FormData();
  form.append('file', new Blob([buffer]), filename);
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('folder', folder);
  form.append('signature', signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
  if (!r.ok) throw new Error(`Cloudinary responded ${r.status}`);
  const data = await r.json();
  if (!data.secure_url) throw new Error('Cloudinary returned no URL');
  return data.secure_url;
}
