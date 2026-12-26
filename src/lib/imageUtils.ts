const MAX_IMAGE_STR_LEN = 65000;

/**
 * Validates that a product image URL is either empty, an http(s) URL,
 * or a safe raster base64 data URL (jpeg/jpg/png/webp).
 */
export function sanitizeImageUrl(raw: string | undefined | null): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (value.length > MAX_IMAGE_STR_LEN) return '';
  if (/^https?:\/\/\S+/i.test(value)) return value;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(value)) {
    return value;
  }
  return '';
}

export function isValidImageInput(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  return sanitizeImageUrl(value).length > 0;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function renderCompressedJpeg(img: HTMLImageElement, maxSize: number, quality: number): string {
  const srcW = img.naturalWidth || img.width || maxSize;
  const srcH = img.naturalHeight || img.height || maxSize;
  // Center-crop slightly toward square so 36px-48px thumbnails stay crisp and balanced
  const side = Math.min(srcW, srcH);
  const sx = Math.max(0, (srcW - side) / 2);
  const sy = Math.max(0, (srcH - side) / 2);
  const target = Math.min(maxSize, Math.max(64, side));

  const canvas = document.createElement('canvas');
  canvas.width = target;
  canvas.height = target;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image in this browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, target, target);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Resizes and compresses a user-selected image file into a compact JPEG data URL
 * that saves quickly in Firestore and renders sharply in 36px-48px thumbnails.
 */
export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 12 MB.');
  }

  const img = await loadImageFromFile(file);
  const attempts: Array<[number, number]> = [
    [200, 0.72],
    [160, 0.65],
    [128, 0.58],
    [96, 0.5],
  ];

  for (const [size, quality] of attempts) {
    const dataUrl = renderCompressedJpeg(img, size, quality);
    if (dataUrl.length <= MAX_IMAGE_STR_LEN) {
      return dataUrl;
    }
  }

  throw new Error('Could not compress this image small enough. Please try another photo.');
}

/**
 * Resizes and center-crops a customer photo to a compact 150x150px JPEG data URL
 * so avatars remain sharp in circular previews without bloating storage.
 */
export async function compressCustomerAvatar(file: File): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 12 MB.');
  }

  const img = await loadImageFromFile(file);
  const attempts: Array<[number, number]> = [
    [150, 0.74],
    [150, 0.6],
    [120, 0.55],
  ];

  for (const [size, quality] of attempts) {
    const dataUrl = renderCompressedJpeg(img, size, quality);
    if (dataUrl.length <= MAX_IMAGE_STR_LEN) {
      return dataUrl;
    }
  }

  throw new Error('Could not compress this photo small enough. Please try another photo.');
}

export interface ScannedLabelImage {
  mimeType: 'image/jpeg';
  base64Data: string;
}

/**
 * Resizes a captured product label photo proportionally (no cropping, so printed
 * MRP/date stamps near edges remain readable) to max 1024px wide at JPEG 0.8.
 */
export async function compressLabelPhotoForScan(file: File): Promise<ScannedLabelImage> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large. Please take a closer photo under 15 MB.');
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width || 1024;
  const srcH = img.naturalHeight || img.height || 1024;
  const scale = Math.min(1, 1024 / srcW, 1400 / srcH);
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image in this browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  const prefix = 'data:image/jpeg;base64,';
  const base64Data = dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : '';
  if (!base64Data) {
    throw new Error('Failed to encode captured photo.');
  }
  return { mimeType: 'image/jpeg', base64Data };
}

/**
 * Resizes a selected customer photo proportionally (no center-crop, so faces
 * near edges are preserved) to max 512px for fast server-side human verification.
 */
export async function compressPhotoForFaceCheck(file: File): Promise<ScannedLabelImage> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 12 MB.');
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width || 512;
  const srcH = img.naturalHeight || img.height || 512;
  const scale = Math.min(1, 512 / srcW, 512 / srcH);
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image in this browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
  const prefix = 'data:image/jpeg;base64,';
  const base64Data = dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : '';
  if (!base64Data) {
    throw new Error('Failed to encode selected photo.');
  }
  return { mimeType: 'image/jpeg', base64Data };
}

export interface CapturedCustomerFrame {
  avatarDataUrl: string;
  checkPayload: ScannedLabelImage;
}

/**
 * Captures the current live <video> frame onto offscreen canvases and returns:
 * - avatarDataUrl: compact 200x200px center-cropped JPEG (falls back down to 150px if needed)
 * - checkPayload: proportional max 512px JPEG for server-side human-face verification
 */
export function captureVideoFrameForCustomer(
  video: HTMLVideoElement,
  opts?: { mirror?: boolean }
): CapturedCustomerFrame {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || video.readyState < 2) {
    throw new Error('Camera frame is not ready yet. Please try again.');
  }

  const mirror = Boolean(opts?.mirror);

  // 1) Proportional face-check image (max 512px) so full face/shoulders are preserved
  const scale = Math.min(1, 512 / vw, 512 / vh);
  const checkW = Math.max(1, Math.round(vw * scale));
  const checkH = Math.max(1, Math.round(vh * scale));
  const checkCanvas = document.createElement('canvas');
  checkCanvas.width = checkW;
  checkCanvas.height = checkH;
  const checkCtx = checkCanvas.getContext('2d');
  if (!checkCtx) {
    throw new Error('Unable to process camera image in this browser.');
  }

  checkCtx.fillStyle = '#FFFFFF';
  checkCtx.fillRect(0, 0, checkW, checkH);
  checkCtx.imageSmoothingEnabled = true;
  checkCtx.imageSmoothingQuality = 'high';
  if (mirror) {
    checkCtx.translate(checkW, 0);
    checkCtx.scale(-1, 1);
  }
  checkCtx.drawImage(video, 0, 0, checkW, checkH);

  const checkDataUrl = checkCanvas.toDataURL('image/jpeg', 0.8);
  const prefix = 'data:image/jpeg;base64,';
  const base64Data = checkDataUrl.startsWith(prefix) ? checkDataUrl.slice(prefix.length) : '';
  if (!base64Data) {
    throw new Error('Failed to capture camera frame.');
  }

  // 2) Crisp square customer avatar (200x200px JPEG, falling back to 150px if needed)
  const side = Math.min(vw, vh);
  const sx = Math.max(0, (vw - side) / 2);
  const sy = Math.max(0, (vh - side) / 2);
  const attempts: Array<[number, number]> = [
    [200, 0.78],
    [180, 0.72],
    [150, 0.68],
  ];

  let avatarDataUrl = '';
  for (const [size, quality] of attempts) {
    const target = Math.min(size, Math.max(64, side));
    const avatarCanvas = document.createElement('canvas');
    avatarCanvas.width = target;
    avatarCanvas.height = target;
    const avatarCtx = avatarCanvas.getContext('2d');
    if (!avatarCtx) {
      throw new Error('Unable to process camera image in this browser.');
    }
    avatarCtx.fillStyle = '#FFFFFF';
    avatarCtx.fillRect(0, 0, target, target);
    avatarCtx.imageSmoothingEnabled = true;
    avatarCtx.imageSmoothingQuality = 'high';
    if (mirror) {
      avatarCtx.translate(target, 0);
      avatarCtx.scale(-1, 1);
    }
    avatarCtx.drawImage(video, sx, sy, side, side, 0, 0, target, target);
    const candidate = avatarCanvas.toDataURL('image/jpeg', quality);
    if (candidate.length <= MAX_IMAGE_STR_LEN) {
      avatarDataUrl = candidate;
      break;
    }
  }

  if (!avatarDataUrl) {
    throw new Error('Could not compress captured photo. Please try again.');
  }

  return {
    avatarDataUrl,
    checkPayload: { mimeType: 'image/jpeg', base64Data },
  };
}

