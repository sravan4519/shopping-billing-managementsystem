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
