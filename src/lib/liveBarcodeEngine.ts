import { BaseLoggger, Html5QrcodeSupportedFormats } from 'html5-qrcode/esm/core';
import { ZXingHtml5QrcodeDecoder } from 'html5-qrcode/esm/zxing-html5-qrcode-decoder';

export type LiveScanType = 'auto' | 'qr' | 'barcode';

export interface LiveDecodeHit {
  text: string;
  formatName: string;
  engine: 'native' | 'zxing';
}

interface DetectedBarcodeLike {
  rawValue?: string;
  format?: string;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcodeLike[]>;
}

interface BarcodeDetectorCtor {
  new (opts?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

export const ALL_BARCODE_FORMATS: Html5QrcodeSupportedFormats[] = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
];

export const ALL_QR_FORMATS: Html5QrcodeSupportedFormats[] = [
  Html5QrcodeSupportedFormats.QR_CODE,
];

export const ALL_SCAN_FORMATS: Html5QrcodeSupportedFormats[] = [
  ...ALL_BARCODE_FORMATS,
  ...ALL_QR_FORMATS,
];

const NATIVE_FORMAT_MAP = new Map<string, string>([
  ['ean_13', 'EAN_13'],
  ['ean_8', 'EAN_8'],
  ['upc_a', 'UPC_A'],
  ['upc_e', 'UPC_E'],
  ['code_128', 'CODE_128'],
  ['code_39', 'CODE_39'],
  ['itf', 'ITF'],
  ['codabar', 'CODABAR'],
  ['qr_code', 'QR_CODE'],
]);

const BARCODE_NATIVE_KEYS = [
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_39',
  'itf',
  'codabar',
];

const QR_NATIVE_KEYS = ['qr_code'];

function getDesiredNativeKeys(scanType: LiveScanType): string[] {
  if (scanType === 'qr') return QR_NATIVE_KEYS;
  if (scanType === 'barcode') return BARCODE_NATIVE_KEYS;
  return [...BARCODE_NATIVE_KEYS, ...QR_NATIVE_KEYS];
}

export function getDesiredZxingFormats(scanType: LiveScanType): Html5QrcodeSupportedFormats[] {
  if (scanType === 'qr') return ALL_QR_FORMATS;
  if (scanType === 'barcode') return ALL_BARCODE_FORMATS;
  return ALL_SCAN_FORMATS;
}

let cachedSupportedNativeFormats: Promise<string[]> | null = null;

/**
 * Safely probes Chrome/Edge/Android BarcodeDetector supported formats ONCE.
 * Never throws and avoids html5-qrcode's bug of passing unsupported formats to the constructor.
 */
async function getSupportedNativeFormats(): Promise<string[]> {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return [];
  const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (!Ctor) return [];
  if (!cachedSupportedNativeFormats) {
    cachedSupportedNativeFormats = (async () => {
      try {
        if (typeof Ctor.getSupportedFormats === 'function') {
          const list = await Ctor.getSupportedFormats();
          return Array.isArray(list) ? list.map((f) => f.toLowerCase()) : [];
        }
        // Fallback probe if browser lacks getSupportedFormats()
        const tested: string[] = [];
        for (const fmt of ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'code_128']) {
          try {
            new Ctor({ formats: [fmt] });
            tested.push(fmt);
          } catch {
            // Unsupported format
          }
        }
        return tested;
      } catch {
        return [];
      }
    })();
  }
  return cachedSupportedNativeFormats;
}

/**
 * Lightweight, reusable dual-engine live scanner that runs directly against a
 * single <video> element with ZERO double getUserMedia calls and ZERO cropping.
 */
export class LiveBarcodeEngine {
  private scanType: LiveScanType;
  private nativeDetector: BarcodeDetectorLike | null = null;
  private nativeReady = false;
  private nativeSupportsAllWanted = false;
  private zxingDecoder: ZXingHtml5QrcodeDecoder | null = null;
  private fullCanvas: HTMLCanvasElement;
  private fullCtx: CanvasRenderingContext2D | null;
  private stripCanvas: HTMLCanvasElement;
  private stripCtx: CanvasRenderingContext2D | null;
  private tickCount = 0;

  constructor(scanType: LiveScanType = 'auto') {
    this.scanType = scanType;
    this.fullCanvas = document.createElement('canvas');
    this.fullCtx = this.fullCanvas.getContext('2d', { willReadFrequently: true });
    this.stripCanvas = document.createElement('canvas');
    this.stripCtx = this.stripCanvas.getContext('2d', { willReadFrequently: true });
    this.buildZxingDecoder();
    void this.initNativeDetector();
  }

  private buildZxingDecoder(): void {
    try {
      this.zxingDecoder = new ZXingHtml5QrcodeDecoder(
        getDesiredZxingFormats(this.scanType),
        false,
        new BaseLoggger(false)
      );
    } catch {
      this.zxingDecoder = null;
    }
  }

  private async initNativeDetector(): Promise<void> {
    this.nativeReady = false;
    this.nativeDetector = null;
    this.nativeSupportsAllWanted = false;

    const supported = await getSupportedNativeFormats();
    if (supported.length === 0) {
      this.nativeReady = true;
      return;
    }

    const wanted = getDesiredNativeKeys(this.scanType);
    const intersection = wanted.filter((fmt) => supported.includes(fmt));
    if (intersection.length === 0) {
      this.nativeReady = true;
      return;
    }

    try {
      const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
      if (Ctor) {
        this.nativeDetector = new Ctor({ formats: intersection });
        this.nativeSupportsAllWanted = wanted.every((fmt) => supported.includes(fmt));
      }
    } catch {
      this.nativeDetector = null;
      this.nativeSupportsAllWanted = false;
    } finally {
      this.nativeReady = true;
    }
  }

  setScanType(next: LiveScanType): void {
    if (this.scanType === next) return;
    this.scanType = next;
    this.buildZxingDecoder();
    void this.initNativeDetector();
  }

  private pickNativeHit(barcodes: DetectedBarcodeLike[]): LiveDecodeHit | null {
    if (!Array.isArray(barcodes) || barcodes.length === 0) return null;
    for (const b of barcodes) {
      const text = (b.rawValue ?? '').trim();
      if (!text) continue;
      const fmtKey = (b.format ?? '').toLowerCase();
      const formatName = NATIVE_FORMAT_MAP.get(fmtKey) || fmtKey.toUpperCase() || 'UNKNOWN';
      return { text, formatName, engine: 'native' };
    }
    return null;
  }

  /**
   * Decodes one frame from a live <video> element without mirroring or aggressive cropping.
   */
  async decodeVideoFrame(video: HTMLVideoElement): Promise<LiveDecodeHit | null> {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh || video.readyState < 2 || video.paused || video.ended) return null;

    this.tickCount += 1;

    // Engine 1: Hardware-accelerated native BarcodeDetector (when ready & confirmed)
    if (this.nativeReady && this.nativeDetector) {
      try {
        const hits = await this.nativeDetector.detect(video);
        const found = this.pickNativeHit(hits);
        if (found) return found;
      } catch {
        // Ignore transient frame decode errors and fall through to ZXing
      }
    }

    // Engine 2: ZXing full un-cropped frame + alternating high-contrast center strip for 1D barcodes
    // Runs every tick when native isn't covering every requested format, or every 2nd tick as a fast backup
    const runZxing =
      Boolean(this.zxingDecoder) && (!this.nativeSupportsAllWanted || this.tickCount % 2 === 0);
    if (!runZxing || !this.zxingDecoder) return null;

    // Draw full un-mirrored frame (capped at 960px wide for fast smooth mobile decoding)
    const maxW = 960;
    const scale = vw > maxW ? maxW / vw : 1;
    const tw = Math.max(1, Math.round(vw * scale));
    const th = Math.max(1, Math.round(vh * scale));
    if (this.fullCanvas.width !== tw || this.fullCanvas.height !== th) {
      this.fullCanvas.width = tw;
      this.fullCanvas.height = th;
    }

    if (this.fullCtx) {
      this.fullCtx.drawImage(video, 0, 0, tw, th);
      try {
        const res = await this.zxingDecoder.decodeAsync(this.fullCanvas);
        if (res?.text?.trim()) {
          return {
            text: res.text.trim(),
            formatName: res.format?.formatName || 'UNKNOWN',
            engine: 'zxing',
          };
        }
      } catch {
        // No code found in full frame
      }
    }

    // Alternate pass: high-contrast center horizontal strip for thin/curved Indian retail 1D barcodes
    if (this.scanType !== 'qr' && this.stripCtx && this.tickCount % 2 === 0) {
      const sx = Math.round(vw * 0.08);
      const sy = Math.round(vh * 0.28);
      const sw = Math.max(1, Math.round(vw * 0.84));
      const sh = Math.max(1, Math.round(vh * 0.44));
      const dstW = Math.min(840, sw);
      const dstH = Math.max(1, Math.round((sh / sw) * dstW));

      if (this.stripCanvas.width !== dstW || this.stripCanvas.height !== dstH) {
        this.stripCanvas.width = dstW;
        this.stripCanvas.height = dstH;
      }

      try {
        this.stripCtx.filter = 'contrast(1.45) grayscale(1)';
        this.stripCtx.drawImage(video, sx, sy, sw, sh, 0, 0, dstW, dstH);
      } catch {
        this.stripCtx.drawImage(video, sx, sy, sw, sh, 0, 0, dstW, dstH);
      } finally {
        try {
          this.stripCtx.filter = 'none';
        } catch {
          // Ignore browsers without filter support
        }
      }

      try {
        const res = await this.zxingDecoder.decodeAsync(this.stripCanvas);
        if (res?.text?.trim()) {
          return {
            text: res.text.trim(),
            formatName: res.format?.formatName || 'UNKNOWN',
            engine: 'zxing',
          };
        }
      } catch {
        // No code found in enhanced strip
      }
    }

    return null;
  }

  /**
   * Decodes a still photo/uploaded image with native BarcodeDetector + ZXing + contrast fallback.
   */
  async decodeImageFile(file: File): Promise<LiveDecodeHit | null> {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = objectUrl;
      });

      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return null;

      // Pass 1: native BarcodeDetector on full image (best accuracy on mobile photos)
      const supported = await getSupportedNativeFormats();
      const wanted = getDesiredNativeKeys('auto').filter((fmt) => supported.includes(fmt));
      if (wanted.length > 0 && 'BarcodeDetector' in window) {
        try {
          const Ctor = (window as unknown as { BarcodeDetector: BarcodeDetectorCtor }).BarcodeDetector;
          const detector = new Ctor({ formats: wanted });
          const hits = await detector.detect(img);
          const found = this.pickNativeHit(hits);
          if (found) return found;
        } catch {
          // Fall through to ZXing
        }
      }

      // Pass 2: ZXing on full image (scaled to max 1600px)
      const decoder = new ZXingHtml5QrcodeDecoder(ALL_SCAN_FORMATS, false, new BaseLoggger(false));
      const maxDim = 1600;
      const scale = Math.max(w, h) > maxDim ? maxDim / Math.max(w, h) : 1;
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);

      try {
        const res = await decoder.decodeAsync(canvas);
        if (res?.text?.trim()) {
          return {
            text: res.text.trim(),
            formatName: res.format?.formatName || 'UNKNOWN',
            engine: 'zxing',
          };
        }
      } catch {
        // Retry with high contrast grayscale
      }

      // Pass 3: high-contrast grayscale retry for dim/smudged photos
      try {
        ctx.filter = 'contrast(1.55) brightness(1.05) grayscale(1)';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        try {
          ctx.filter = 'none';
        } catch {
          // Ignore browsers without filter support
        }
        const res = await decoder.decodeAsync(canvas);
        if (res?.text?.trim()) {
          return {
            text: res.text.trim(),
            formatName: res.format?.formatName || 'UNKNOWN',
            engine: 'zxing',
          };
        }
      } catch {
        // Give up cleanly
      } finally {
        try {
          ctx.filter = 'none';
        } catch {
          // Ignore browsers without filter support
        }
      }

      return null;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function applyTrackContinuousFocus(stream: MediaStream): Promise<void> {
  try {
    const track = stream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') return;
    const caps = track.getCapabilities() as MediaTrackCapabilities & { focusMode?: string[] };
    if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
      await track.applyConstraints({
        advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
      });
    }
  } catch {
    // Not supported on this camera — safe to ignore
  }
}

export function getTrackZoomRange(stream: MediaStream): { min: number; max: number; current: number } | null {
  try {
    const track = stream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') return null;
    const caps = track.getCapabilities() as MediaTrackCapabilities & {
      zoom?: { min?: number; max?: number };
    };
    if (!caps.zoom || typeof caps.zoom.min !== 'number' || typeof caps.zoom.max !== 'number') {
      return null;
    }
    if (caps.zoom.max <= caps.zoom.min + 0.1) return null;
    const settings = track.getSettings?.() as (MediaTrackSettings & { zoom?: number }) | undefined;
    return {
      min: caps.zoom.min,
      max: caps.zoom.max,
      current: typeof settings?.zoom === 'number' ? settings.zoom : caps.zoom.min,
    };
  } catch {
    return null;
  }
}

export async function setTrackZoomLevel(stream: MediaStream, zoom: number): Promise<boolean> {
  try {
    const track = stream.getVideoTracks()[0];
    if (!track) return false;
    await track.applyConstraints({
      advanced: [{ zoom } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export function isTrackTorchSupported(stream: MediaStream): boolean {
  try {
    const track = stream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') return false;
    const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
    return Boolean(caps.torch);
  } catch {
    return false;
  }
}

export async function setTrackTorch(stream: MediaStream, enabled: boolean): Promise<boolean> {
  try {
    const track = stream.getVideoTracks()[0];
    if (!track) return false;
    await track.applyConstraints({
      advanced: [{ torch: enabled } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export async function enumerateVideoCameras(): Promise<Array<{ id: string; label: string }>> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === 'videoinput')
      .map((d, idx) => ({
        id: d.deviceId,
        label: d.label || `Camera ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}
