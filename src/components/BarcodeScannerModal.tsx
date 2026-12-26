import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Flashlight,
  FlashlightOff,
  ImageUp,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  ScanBarcode,
  ScanLine,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SCANNER_I18N } from '../i18n/scannerTranslations';
import {
  CameraAccessResult,
  CameraErrorType,
  isLikelyInIframe,
  isRetailBarcode,
  isValidScannedCode,
  lookupOpenFoodFacts,
  normalizeCode,
  normalizeQrText,
  parseQrPayload,
  playScanFeedback,
  requestCameraStream,
  stopMediaStream,
} from '../lib/barcodeLookup';
import { compressImageFile } from '../lib/imageUtils';
import {
  applyTrackContinuousFocus,
  enumerateVideoCameras,
  getTrackZoomRange,
  isTrackTorchSupported,
  LiveBarcodeEngine,
  LiveScanType,
  setTrackTorch,
  setTrackZoomLevel,
} from '../lib/liveBarcodeEngine';
import { AppLanguage, ShopProductDoc } from '../types/shop';
import { ProductThumb } from './ProductThumb';

export interface BulkScannedItem {
  key: string;
  barcode: string;
  existingProduct?: ShopProductDoc;
  name: string;
  purchasePrice: string;
  imageUrl: string;
  qty: number;
  lookupState: 'idle' | 'loading' | 'found' | 'not_found' | 'network_error';
}

export interface ScanSingleMeta {
  imageDataUrl?: string;
  source: 'live' | 'photo' | 'manual';
}

interface BarcodeScannerModalProps {
  open: boolean;
  language: AppLanguage;
  mode: 'single' | 'bulk';
  title?: string;
  initialCameraResult?: CameraAccessResult | null;
  onClose: () => void;
  onScanSingle?: (code: string, meta?: ScanSingleMeta) => void;
  onFallbackPhoto?: (file: File, imageDataUrl?: string) => void;
  products?: ShopProductDoc[];
  onBulkSave?: (items: BulkScannedItem[]) => Promise<void>;
}

const DUPLICATE_COOLDOWN_MS = 2000;
const BULK_CONFIRM_WINDOW_MS = 650;
const DECODE_INTERVAL_MS = 160;

function hasLiveVideoTrack(stream: MediaStream | null | undefined): stream is MediaStream {
  if (!stream) return false;
  return stream.getVideoTracks().some((t) => t.readyState === 'live');
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  open,
  language,
  mode,
  title,
  initialCameraResult = null,
  onClose,
  onScanSingle,
  onFallbackPhoto,
  products = [],
  onBulkSave,
}) => {
  const s = SCANNER_I18N[language];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const engineRef = useRef<LiveBarcodeEngine | null>(null);
  const decodeTimerRef = useRef<number | null>(null);
  const singleCloseTimerRef = useRef<number | null>(null);
  const decodeBusyRef = useRef(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const albumInputRef = useRef<HTMLInputElement>(null);
  const singleDoneRef = useRef(false);
  const lastScanMapRef = useRef<Map<string, number>>(new Map());
  const pendingBulkRef = useRef<{ code: string; ts: number } | null>(null);
  const scanPausedRef = useRef(false);
  const scanTypeRef = useRef<LiveScanType>('auto');
  const activeRef = useRef(false);
  const productsRef = useRef<ShopProductDoc[]>(products);
  productsRef.current = products;

  const [scanType, setScanType] = useState<LiveScanType>('auto');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraErrorType, setCameraErrorType] = useState<CameraErrorType | null>(null);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [scanPaused, setScanPaused] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number; current: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [flashTick, setFlashTick] = useState(0);
  const [lockedCode, setLockedCode] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [decodingPhoto, setDecodingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [failedPhoto, setFailedPhoto] = useState<{ file: File; previewUrl: string } | null>(null);

  const [queue, setQueue] = useState<BulkScannedItem[]>([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  scanTypeRef.current = scanType;
  scanPausedRef.current = scanPaused;

  const getErrorText = useCallback(
    (type?: CameraErrorType): string => {
      switch (type) {
        case 'permission':
          return s.errPermission;
        case 'blocked':
          return s.errBlocked;
        case 'no_camera':
          return s.errNoCamera;
        case 'unsupported':
          return s.errUnsupported;
        default:
          return s.errGeneric;
      }
    },
    [s]
  );

  const stopDecodeLoop = useCallback(() => {
    if (decodeTimerRef.current !== null) {
      window.clearTimeout(decodeTimerRef.current);
      decodeTimerRef.current = null;
    }
    decodeBusyRef.current = false;
  }, []);

  const stopLiveStream = useCallback(() => {
    stopDecodeLoop();
    if (singleCloseTimerRef.current !== null) {
      window.clearTimeout(singleCloseTimerRef.current);
      singleCloseTimerRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // Ignore pause error
      }
      video.srcObject = null;
    }
    if (streamRef.current) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
    setZoomRange(null);
    setZoomed(false);
  }, [stopDecodeLoop]);

  const handleBulkCode = useCallback(
    (
      decodedRaw: string,
      opts?: { formatName?: string; skipDebounce?: boolean; imageDataUrl?: string }
    ) => {
      if (scanPausedRef.current && !opts?.skipDebounce) return;
      const isQrFormat = opts?.formatName?.toUpperCase() === 'QR_CODE';
      const rawPreserved = normalizeQrText(decodedRaw);
      const code = normalizeCode(decodedRaw);
      if (!rawPreserved && !code) return;
      const keyForCheck = isQrFormat ? rawPreserved : code;

      if (!opts?.skipDebounce && !isValidScannedCode(keyForCheck, opts?.formatName)) {
        return;
      }
      if (opts?.skipDebounce && !isQrFormat && (code.length < 4 || /^(.)\1+$/.test(code))) {
        return;
      }

      const now = Date.now();
      const mapKey = code || rawPreserved;
      const prevTime = lastScanMapRef.current.get(mapKey) ?? 0;
      if (now - prevTime < DUPLICATE_COOLDOWN_MS) {
        return;
      }

      if (!opts?.skipDebounce) {
        const pending = pendingBulkRef.current;
        if (pending && pending.code === mapKey && now - pending.ts <= BULK_CONFIRM_WINDOW_MS) {
          pendingBulkRef.current = null;
        } else {
          pendingBulkRef.current = { code: mapKey, ts: now };
          return;
        }
      }

      lastScanMapRef.current.set(mapKey, now);
      playScanFeedback();
      setFlashTick((t) => t + 1);
      setLockedCode(mapKey.slice(0, 28));
      setBulkError(null);
      setPhotoError(null);

      const qr = parseQrPayload(decodedRaw);
      const lookupKey = qr?.barcode || code;
      const lowerKey = lookupKey.toLowerCase();

      const matched = productsRef.current.find(
        (p) =>
          (p.barcode && p.barcode.trim().toLowerCase() === lowerKey) ||
          (p.sku && p.sku.trim().toLowerCase() === lowerKey)
      );

      if (matched) {
        setQueue((prev) => {
          const existingIdx = prev.findIndex(
            (item) =>
              item.existingProduct?.id === matched.id || item.barcode.toLowerCase() === lowerKey
          );
          if (existingIdx >= 0) {
            const nextQty = prev[existingIdx].qty + 1;
            setScanBanner(s.bulkIncremented(matched.name, nextQty));
            return prev.map((item, idx) =>
              idx === existingIdx ? { ...item, qty: nextQty } : item
            );
          }
          setScanBanner(s.bulkAddedOne(matched.name));
          return [
            {
              key: `exist_${matched.id}`,
              barcode: matched.barcode || lookupKey,
              existingProduct: matched,
              name: matched.name,
              purchasePrice: String(matched.purchasePrice ?? 0),
              imageUrl: matched.imageUrl || '',
              qty: 1,
              lookupState: 'idle',
            },
            ...prev,
          ];
        });
        return;
      }

      let addedNew = false;
      const rowKey = `new_${lookupKey}_${now}`;
      setQueue((prev) => {
        const existingIdx = prev.findIndex((item) => item.barcode.toLowerCase() === lowerKey);
        if (existingIdx >= 0) {
          const nextQty = prev[existingIdx].qty + 1;
          setScanBanner(s.bulkIncremented(prev[existingIdx].name || lookupKey, nextQty));
          return prev.map((item, idx) =>
            idx === existingIdx ? { ...item, qty: nextQty } : item
          );
        }
        addedNew = true;
        setScanBanner(s.bulkAddedOne(qr?.name || lookupKey));
        const shouldLookup = !qr?.name && isRetailBarcode(lookupKey);
        return [
          {
            key: rowKey,
            barcode: lookupKey,
            name: qr?.name || '',
            purchasePrice:
              qr?.purchasePrice !== undefined
                ? String(qr.purchasePrice)
                : qr?.price !== undefined
                ? String(qr.price)
                : '',
            imageUrl: qr?.imageUrl || opts?.imageDataUrl || '',
            qty: 1,
            lookupState: shouldLookup ? 'loading' : 'idle',
          },
          ...prev,
        ];
      });

      if (addedNew && !qr?.name && isRetailBarcode(lookupKey)) {
        void lookupOpenFoodFacts(lookupKey).then((res) => {
          if (!activeRef.current) return;
          setQueue((prev) =>
            prev.map((item) => {
              if (item.barcode !== lookupKey || item.existingProduct) return item;
              if (res.status === 'found') {
                return {
                  ...item,
                  name: item.name || res.name || '',
                  imageUrl: item.imageUrl || res.imageUrl || '',
                  lookupState: 'found',
                };
              }
              return { ...item, lookupState: res.status };
            })
          );
        });
      }
    },
    [s]
  );

  const handleDecoded = useCallback(
    (
      decodedText: string,
      formatName?: string,
      skipDebounce = false,
      meta?: ScanSingleMeta
    ) => {
      if (!activeRef.current) return;
      if (mode === 'bulk') {
        handleBulkCode(decodedText, {
          formatName,
          skipDebounce,
          imageDataUrl: meta?.imageDataUrl,
        });
        return;
      }
      if (singleDoneRef.current) return;
      const isQr =
        formatName?.toUpperCase() === 'QR_CODE' ||
        decodedText.trim().length > 24 ||
        /[{}\n:=]/.test(decodedText);
      const preserved = normalizeQrText(decodedText);
      const code = isQr ? preserved : normalizeCode(decodedText);
      if (!code) return;
      if (!skipDebounce && !isValidScannedCode(code, formatName)) return;
      if (skipDebounce && !isQr && (code.length < 4 || /^(.)\1+$/.test(code))) return;
      singleDoneRef.current = true;
      stopDecodeLoop();
      playScanFeedback();
      setFlashTick((t) => t + 1);
      setLockedCode(isQr ? 'QR Code' : code.slice(0, 24));
      if (singleCloseTimerRef.current !== null) {
        window.clearTimeout(singleCloseTimerRef.current);
      }
      singleCloseTimerRef.current = window.setTimeout(() => {
        singleCloseTimerRef.current = null;
        if (!activeRef.current) return;
        stopLiveStream();
        onScanSingle?.(code, meta ?? { source: skipDebounce ? 'photo' : 'live' });
        onClose();
      }, 360);
    },
    [mode, handleBulkCode, stopDecodeLoop, stopLiveStream, onScanSingle, onClose]
  );

  const scheduleDecodeLoop = useCallback(() => {
    stopDecodeLoop();
    const tick = async () => {
      if (!activeRef.current) return;
      const video = videoRef.current;
      const engine = engineRef.current;
      if (
        video &&
        engine &&
        !scanPausedRef.current &&
        !singleDoneRef.current &&
        !decodeBusyRef.current &&
        video.readyState >= 2
      ) {
        decodeBusyRef.current = true;
        try {
          const hit = await engine.decodeVideoFrame(video);
          if (hit && activeRef.current) {
            handleDecoded(hit.text, hit.formatName, false);
          }
        } catch {
          // Safe to ignore single-frame decode error
        } finally {
          decodeBusyRef.current = false;
        }
      }
      if (activeRef.current && !singleDoneRef.current) {
        decodeTimerRef.current = window.setTimeout(() => {
          void tick();
        }, DECODE_INTERVAL_MS);
      }
    };
    decodeTimerRef.current = window.setTimeout(() => {
      void tick();
    }, 80);
  }, [handleDecoded, stopDecodeLoop]);

  const attachStreamToVideo = useCallback(
    async (stream: MediaStream, preferredId?: string) => {
      if (!activeRef.current) {
        stopMediaStream(stream);
        return false;
      }

      streamRef.current = stream;

      // Ensure our engine matches the active scan type
      if (!engineRef.current) {
        engineRef.current = new LiveBarcodeEngine(scanTypeRef.current);
      } else {
        engineRef.current.setScanType(scanTypeRef.current);
      }

      // Set cameraState to active/starting so <video> is mounted
      setCameraState('starting');
      setCameraError(null);
      setCameraErrorType(null);

      // Wait briefly for React to commit the <video> node if coming back from error state
      let video = videoRef.current;
      for (let i = 0; i < 12 && !video && activeRef.current; i += 1) {
        await new Promise((r) => window.requestAnimationFrame(r));
        video = videoRef.current;
      }

      if (!activeRef.current || !video) {
        return false;
      }

      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;

      try {
        await video.play();
      } catch {
        // Retry once after loadedmetadata
        await new Promise<void>((resolve) => {
          const done = () => {
            video?.removeEventListener('loadedmetadata', done);
            resolve();
          };
          video?.addEventListener('loadedmetadata', done, { once: true });
          window.setTimeout(done, 1200);
        });
        try {
          await video.play();
        } catch {
          // Proceed even if play promise is deferred
        }
      }

      if (!activeRef.current) {
        return false;
      }

      // Apply continuous autofocus & probe torch/zoom capabilities
      void applyTrackContinuousFocus(stream);
      setTorchSupported(isTrackTorchSupported(stream));
      setTorchOn(false);
      setZoomRange(getTrackZoomRange(stream));
      setZoomed(false);

      setCameraState('active');
      scheduleDecodeLoop();

      // Enumerate available video devices once permission is active
      void enumerateVideoCameras().then((list) => {
        if (!activeRef.current) return;
        setCameras(list);
        const activeTrackId = stream.getVideoTracks()[0]?.getSettings?.().deviceId;
        const pick = preferredId || activeTrackId;
        if (pick && list.some((c) => c.id === pick)) {
          setSelectedCameraId(pick);
        } else if (list.length > 0) {
          setSelectedCameraId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0].id));
        }
      });

      return true;
    },
    [scheduleDecodeLoop]
  );

  const startLiveCamera = useCallback(
    async (opts?: { preferredCameraId?: string; preAcquired?: CameraAccessResult | null }) => {
      stopLiveStream();
      if (!activeRef.current) return;

      setCameraState('starting');
      setCameraError(null);
      setCameraErrorType(null);
      setPhotoError(null);

      // 1) Directly reuse the live pre-acquired MediaStream from the click gesture (NO double getUserMedia!)
      if (opts?.preAcquired && !opts.preferredCameraId) {
        if (hasLiveVideoTrack(opts.preAcquired.stream)) {
          await attachStreamToVideo(opts.preAcquired.stream, opts.preAcquired.preferredDeviceId);
          return;
        }
        if (opts.preAcquired.errorType) {
          setCameraState('error');
          setCameraErrorType(opts.preAcquired.errorType);
          setCameraError(getErrorText(opts.preAcquired.errorType));
          return;
        }
      }

      // 2) Otherwise request a fresh stream once
      const res = await requestCameraStream(opts?.preferredCameraId);
      if (!activeRef.current) {
        stopMediaStream(res.stream);
        return;
      }
      if (!hasLiveVideoTrack(res.stream)) {
        const errType = res.errorType || 'generic';
        setCameraState('error');
        setCameraErrorType(errType);
        setCameraError(getErrorText(errType));
        return;
      }

      await attachStreamToVideo(res.stream, res.preferredDeviceId || opts?.preferredCameraId);
    },
    [attachStreamToVideo, getErrorText, stopLiveStream]
  );

  // Lock body scroll while open and always restore '' on close/unmount
  useEffect(() => {
    if (!open) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Lifecycle when modal opens/closes
  useEffect(() => {
    if (!open) {
      activeRef.current = false;
      stopLiveStream();
      return;
    }

    activeRef.current = true;
    singleDoneRef.current = false;
    lastScanMapRef.current.clear();
    pendingBulkRef.current = null;
    scanPausedRef.current = false;
    setScanPaused(false);
    setCameraState('starting');
    setCameraError(null);
    setCameraErrorType(null);
    setLockedCode(null);
    setManualInput('');
    setScanBanner(null);
    setBulkError(null);
    setPhotoError(null);
    setFailedPhoto(null);
    if (mode === 'bulk') {
      setQueue([]);
    }
    setSelectedCameraId(initialCameraResult?.preferredDeviceId || '');

    void startLiveCamera({ preAcquired: initialCameraResult });

    return () => {
      activeRef.current = false;
      stopLiveStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, initialCameraResult]);

  // Auto-clear transient scan banner & lock-on chip in bulk mode
  useEffect(() => {
    if (!scanBanner) return;
    const t = window.setTimeout(() => setScanBanner(null), 2200);
    return () => window.clearTimeout(t);
  }, [scanBanner]);

  useEffect(() => {
    if (!lockedCode || mode !== 'bulk') return;
    const t = window.setTimeout(() => setLockedCode(null), 900);
    return () => window.clearTimeout(t);
  }, [lockedCode, mode]);

  const handleSelectCamera = async (deviceId: string) => {
    if (!deviceId || deviceId === selectedCameraId) return;
    setSelectedCameraId(deviceId);
    pendingBulkRef.current = null;
    await startLiveCamera({ preferredCameraId: deviceId });
  };

  const handleChangeScanType = (nextType: LiveScanType) => {
    if (nextType === scanType) return;
    scanTypeRef.current = nextType;
    setScanType(nextType);
    pendingBulkRef.current = null;
    setPhotoError(null);
    engineRef.current?.setScanType(nextType);
  };

  const handleRetryCamera = async () => {
    pendingBulkRef.current = null;
    await startLiveCamera({ preferredCameraId: selectedCameraId || undefined });
  };

  const handleSwitchCamera = async () => {
    if (cameras.length < 2) return;
    const currentIdx = cameras.findIndex((c) => c.id === selectedCameraId);
    const nextIdx = ((currentIdx >= 0 ? currentIdx : 0) + 1) % cameras.length;
    const nextId = cameras[nextIdx].id;
    setSelectedCameraId(nextId);
    pendingBulkRef.current = null;
    await startLiveCamera({ preferredCameraId: nextId });
  };

  const handleTogglePause = () => {
    pendingBulkRef.current = null;
    setScanPaused((prev) => {
      const next = !prev;
      scanPausedRef.current = next;
      return next;
    });
  };

  const handleToggleTorch = async () => {
    const stream = streamRef.current;
    if (!stream || !torchSupported) return;
    const next = !torchOn;
    const ok = await setTrackTorch(stream, next);
    if (ok) {
      setTorchOn(next);
    } else {
      setTorchSupported(false);
    }
  };

  const handleToggleZoom = async () => {
    const stream = streamRef.current;
    if (!stream || !zoomRange) return;
    const target = zoomed ? zoomRange.min : Math.min(zoomRange.max, Math.max(zoomRange.min * 2, 2));
    const ok = await setTrackZoomLevel(stream, target);
    if (ok) {
      setZoomed(!zoomed);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodingPhoto(true);
    setPhotoError(null);
    setFailedPhoto(null);

    const thumbPromise = compressImageFile(file).catch(() => '');
    const engine = engineRef.current ?? new LiveBarcodeEngine('auto');

    try {
      const [hit, thumb] = await Promise.all([engine.decodeImageFile(file), thumbPromise]);
      const imageDataUrl = thumb || undefined;

      if (hit?.text) {
        handleDecoded(hit.text, hit.formatName, true, {
          imageDataUrl,
          source: 'photo',
        });
      } else {
        setPhotoError(s.photoDecodeError);
        if (onFallbackPhoto) {
          setFailedPhoto({ file, previewUrl: imageDataUrl || '' });
        }
      }
    } catch {
      const imageDataUrl = (await thumbPromise) || undefined;
      setPhotoError(s.photoDecodeError);
      if (onFallbackPhoto) {
        setFailedPhoto({ file, previewUrl: imageDataUrl || '' });
      }
    } finally {
      setDecodingPhoto(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualInput.trim();
    if (!trimmed) return;
    if (mode === 'bulk') {
      handleBulkCode(trimmed, { skipDebounce: true });
      setManualInput('');
    } else {
      onScanSingle?.(trimmed, { source: 'manual' });
      onClose();
    }
  };

  const totals = useMemo(() => {
    const items = queue.length;
    const units = queue.reduce((sum, item) => sum + item.qty, 0);
    return { items, units };
  }, [queue]);

  const handleSaveBulk = async () => {
    if (!onBulkSave || queue.length === 0) return;
    setBulkError(null);
    const missingName = queue.some((item) => !item.existingProduct && !item.name.trim());
    if (missingName) {
      setBulkError(s.bulkNeedNames);
      return;
    }
    setBulkSaving(true);
    try {
      await onBulkSave(queue);
      onClose();
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : s.errGeneric);
    } finally {
      setBulkSaving(false);
    }
  };

  const showOpenInNewTab =
    typeof window !== 'undefined' &&
    (cameraErrorType === 'blocked' || isLikelyInIframe());

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-0 sm:p-4 bg-black/45 ds-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title || (mode === 'bulk' ? s.modalTitleBulk : s.modalTitleSingle)}
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => void handlePhotoSelect(e)}
        className="hidden"
      />
      <input
        ref={albumInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handlePhotoSelect(e)}
        className="hidden"
      />

      <div
        className={`ds-modal-panel-3d w-full h-full sm:h-auto sm:max-h-[90dvh] flex flex-col bg-white sm:border border-[#D1D5DB] sm:rounded-xl overflow-hidden shadow-2xl ${
          mode === 'bulk' ? 'sm:max-w-xl' : 'sm:max-w-md'
        }`}
      >
        {/* Pinned Header */}
        <div className="px-4 py-3 border-b border-[#D1D5DB] bg-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] flex items-center justify-center shrink-0">
              <ScanBarcode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#111827] truncate">
                {title || (mode === 'bulk' ? s.modalTitleBulk : s.modalTitleSingle)}
              </h2>
              {mode === 'bulk' && (
                <p className="text-[11px] text-[#4B5563] truncate">{s.bulkSubtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.closeManual}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#4B5563] hover:text-[#111827] hover:bg-[#F4F6F8] cursor-pointer shrink-0"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scrollable Middle Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain ds-touch-scroll flex flex-col">
          <div className="p-4 bg-[#F4F6F8] border-b border-[#D1D5DB] shrink-0 space-y-3">
            {cameraState === 'error' ? (
              <div className="rounded-xl bg-white border border-[#D1D5DB] p-5 text-center space-y-4">
                <div className="mx-auto w-11 h-11 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#111827]">
                    {s.cameraUnavailableShort}
                  </p>
                  {cameraError && (
                    <p className="text-xs text-[#6B7280] leading-relaxed">{cameraError}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={decodingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="ds-btn min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {decodingPhoto ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    <span>{decodingPhoto ? s.decodingPhoto : s.snapPhotoBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={decodingPhoto}
                    onClick={() => albumInputRef.current?.click()}
                    className="ds-btn min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F766E] bg-white border-2 border-[#0F766E] hover:bg-[#F0FDFA] rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    <ImageUp className="w-4 h-4" />
                    <span>{s.uploadImageBtn}</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleRetryCamera()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#374151] hover:text-[#0F766E] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{s.retryCamera}</span>
                  </button>
                  {showOpenInNewTab && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#115E59] underline underline-offset-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{s.openInNewTab}</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Live Scanner Type Switcher: Auto / QR Code / Barcode */}
                <div
                  role="tablist"
                  aria-label="Scanner type"
                  className="grid grid-cols-3 gap-1 p-1 bg-white border border-[#D1D5DB] rounded-lg"
                >
                  {(
                    [
                      { id: 'auto', label: s.scanTypeAuto, Icon: ScanLine },
                      { id: 'qr', label: s.scanTypeQr, Icon: QrCode },
                      { id: 'barcode', label: s.scanTypeBarcode, Icon: ScanBarcode },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = scanType === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleChangeScanType(id)}
                        className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all whitespace-nowrap ${
                          active
                            ? 'bg-[#0F766E] text-white shadow-xs'
                            : 'text-[#374151] hover:bg-[#F4F6F8]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Un-Mirrored, Un-Cropped Camera Viewport with Subtle 3D Reticle */}
                <div
                  className={`ds-scanner-stage relative w-full overflow-hidden rounded-xl bg-[#111827] border border-[#D1D5DB] ${
                    mode === 'bulk'
                      ? 'h-52 sm:h-60'
                      : scanType === 'qr'
                      ? 'h-72 sm:h-80'
                      : 'h-64 sm:h-72'
                  }`}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                    style={{ transform: 'none' }}
                  />

                  {/* Crisp scanning reticle overlay */}
                  {cameraState === 'active' && !scanPaused && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5">
                      <div
                        className={`relative transition-transform duration-200 ${
                          lockedCode ? 'ds-reticle-lock' : ''
                        } ${
                          scanType === 'qr'
                            ? 'w-[186px] h-[186px] sm:w-[210px] sm:h-[210px]'
                            : scanType === 'barcode'
                            ? 'w-[84%] max-w-[330px] h-[120px]'
                            : mode === 'bulk'
                            ? 'w-[76%] max-w-[290px] h-[140px]'
                            : 'w-[78%] max-w-[320px] h-[176px]'
                        }`}
                      >
                        <span
                          className={`absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] rounded-tl-md transition-colors ${
                            lockedCode ? 'border-[#22C55E]' : 'border-[#2DD4BF]'
                          }`}
                        />
                        <span
                          className={`absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] rounded-tr-md transition-colors ${
                            lockedCode ? 'border-[#22C55E]' : 'border-[#2DD4BF]'
                          }`}
                        />
                        <span
                          className={`absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] rounded-bl-md transition-colors ${
                            lockedCode ? 'border-[#22C55E]' : 'border-[#2DD4BF]'
                          }`}
                        />
                        <span
                          className={`absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] rounded-br-md transition-colors ${
                            lockedCode ? 'border-[#22C55E]' : 'border-[#2DD4BF]'
                          }`}
                        />
                        {!lockedCode && (
                          <div className="ds-scan-line absolute inset-1.5 pointer-events-none">
                            <div className="w-full h-[2px] bg-[#2DD4BF] rounded-full shadow-[0_0_12px_rgba(45,212,191,0.85)]" />
                          </div>
                        )}
                      </div>
                      {lockedCode ? (
                        <div className="px-3 py-1 rounded-md bg-[#15803D] text-white text-xs font-mono font-semibold inline-flex items-center gap-1.5 shadow-md">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {s.detectedLabel}: {lockedCode}
                          </span>
                        </div>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded bg-black/65 text-white text-[11px] font-medium">
                          {scanType === 'qr'
                            ? s.pointAtQr
                            : scanType === 'barcode'
                            ? s.pointAtBarcode
                            : s.alignBarcodeHint}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Paused overlay in Bulk mode */}
                  {mode === 'bulk' && scanPaused && cameraState === 'active' && (
                    <div className="absolute inset-0 bg-white/85 flex flex-col items-center justify-center gap-2 p-4 text-center">
                      <Pause className="w-7 h-7 text-[#0F766E]" />
                      <p className="text-xs sm:text-sm font-semibold text-[#111827] max-w-xs">
                        {s.scanPausedOverlay}
                      </p>
                    </div>
                  )}

                  {/* Brief teal/green flash on confirmed valid scan */}
                  {flashTick > 0 && (
                    <div
                      key={flashTick}
                      className="ds-scan-flash pointer-events-none absolute inset-0 rounded-xl"
                    />
                  )}

                  {/* Starting state */}
                  {cameraState === 'starting' && (
                    <div className="absolute inset-0 bg-white flex flex-col items-center justify-center gap-2 text-[#374151] p-4 text-center">
                      <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
                      <p className="text-xs font-medium">{s.startingCamera}</p>
                    </div>
                  )}

                  {/* Live feedback chip inside bulk camera */}
                  {mode === 'bulk' && scanBanner && (
                    <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-md bg-[#0F766E] text-white text-xs font-semibold flex items-center gap-1.5 max-w-[92%] whitespace-nowrap truncate shadow-md">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{scanBanner}</span>
                    </div>
                  )}
                </div>

                {/* Camera selector dropdown when multiple cameras exist */}
                {cameras.length > 1 && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-[#374151] shrink-0">
                      {s.selectCamera}:
                    </label>
                    <select
                      value={selectedCameraId}
                      onChange={(e) => void handleSelectCamera(e.target.value)}
                      className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-[#D1D5DB] rounded-lg text-[#111827] focus:outline-none focus:border-[#0F766E]"
                    >
                      {cameras.map((cam, idx) => (
                        <option key={cam.id} value={cam.id}>
                          {cam.label || `Camera ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Camera controls & guidance */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
                  <div className="min-w-0">
                    <div className="font-medium text-[#111827] truncate">
                      {scanType === 'qr'
                        ? s.pointAtQr
                        : scanType === 'barcode'
                        ? s.pointAtBarcode
                        : mode === 'bulk'
                        ? s.alignBarcodeHint
                        : s.pointAtCode}
                    </div>
                    <div className="text-[11px] text-[#6B7280]">{s.supportedFormats}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    {mode === 'bulk' && cameraState === 'active' && (
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        className={`ds-btn min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                          scanPaused
                            ? 'bg-[#0F766E] text-white border-[#0F766E] hover:bg-[#115E59]'
                            : 'bg-white text-[#0F766E] border-[#0F766E] hover:bg-[#F0FDFA]'
                        }`}
                      >
                        {scanPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        {scanPaused ? s.resumeScan : s.pauseScan}
                      </button>
                    )}
                    {zoomRange && cameraState === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleToggleZoom()}
                        className="ds-btn min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                        {zoomed ? '1×' : '2×'}
                      </button>
                    )}
                    {torchSupported && cameraState === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleToggleTorch()}
                        className={`ds-btn min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-lg cursor-pointer whitespace-nowrap ${
                          torchOn
                            ? 'bg-[#0F766E] border-[#0F766E] text-white hover:bg-[#115E59]'
                            : 'bg-white border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827]'
                        }`}
                      >
                        {torchOn ? (
                          <FlashlightOff className="w-3.5 h-3.5" />
                        ) : (
                          <Flashlight className="w-3.5 h-3.5" />
                        )}
                        {torchOn ? s.torchOff : s.torchOn}
                      </button>
                    )}
                    {cameras.length > 1 && (
                      <button
                        type="button"
                        onClick={() => void handleSwitchCamera()}
                        className="ds-btn min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {s.switchCamera}
                      </button>
                    )}
                  </div>
                </div>

                {/* Single secondary fallback underneath live camera view */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={decodingPhoto}
                    onClick={() => albumInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#0F766E] bg-white/80 hover:bg-white border border-[#D1D5DB] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {decodingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F766E]" />
                    ) : (
                      <ImageUp className="w-3.5 h-3.5 text-[#0F766E]" />
                    )}
                    <span>{decodingPhoto ? s.decodingPhoto : s.uploadOrTakePhotoInstead}</span>
                  </button>
                  {showOpenInNewTab && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:text-[#115E59] underline underline-offset-2 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>{s.openInNewTab}</span>
                    </a>
                  )}
                </div>
              </>
            )}

            {photoError && (
              <div className="text-xs bg-red-50 border border-[#FCA5A5] rounded-lg p-3 space-y-2.5">
                <p className="font-medium text-[#DC2626] leading-snug">{photoError}</p>
                {failedPhoto && onFallbackPhoto && (
                  <div className="flex items-center gap-2.5 pt-1">
                    {failedPhoto.previewUrl && (
                      <img
                        src={failedPhoto.previewUrl}
                        alt="Captured item"
                        className="w-11 h-11 rounded-md object-cover border border-[#D1D5DB] shrink-0"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const payload = failedPhoto;
                        setFailedPhoto(null);
                        onClose();
                        onFallbackPhoto(payload.file, payload.previewUrl || undefined);
                      }}
                      className="ds-btn flex-1 min-h-[40px] px-3 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
                    >
                      Read Details &amp; Use Photo (AI)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Quick USB / Bluetooth / manual barcode entry fallback */}
            <div className="pt-2 border-t border-[#E5E7EB]">
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1.5">
                {s.enterBarcodeManually}
              </label>
              <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder={s.manualFallbackPlaceholder}
                  aria-label={s.enterBarcodeManually}
                  className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-sm font-mono bg-white border border-[#D1D5DB] rounded-lg text-[#111827] focus:outline-none focus:border-[#0F766E]"
                />
                <button
                  type="submit"
                  disabled={!manualInput.trim()}
                  className="ds-btn min-h-[44px] px-4 py-2 text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white rounded-lg disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  {s.useCodeBtn}
                </button>
              </form>
            </div>
          </div>

          {/* Continuous Bulk-Scan Queue */}
          {mode === 'bulk' && (
            <div className="flex-1 bg-white divide-y divide-[#E5E7EB] min-h-[140px]">
              {queue.length === 0 ? (
                <div className="py-10 px-6 text-center text-xs sm:text-sm text-[#6B7280]">
                  {s.bulkEmptyQueue}
                </div>
              ) : (
                queue.map((item) => {
                  const isNew = !item.existingProduct;
                  return (
                    <div key={item.key} className="p-3 sm:px-4 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <ProductThumb
                            name={item.name || item.barcode}
                            src={item.imageUrl}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            {isNew ? (
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                  <span className="font-semibold text-[#0F766E]">
                                    {s.bulkNewItemBadge}
                                  </span>
                                  <span className="text-[#9CA3AF]">·</span>
                                  <span className="font-mono text-[#6B7280]">{item.barcode}</span>
                                  {item.lookupState === 'loading' && (
                                    <span className="inline-flex items-center gap-1 text-[#0F766E]">
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      {s.lookingUp}
                                    </span>
                                  )}
                                  {item.lookupState === 'found' && (
                                    <span className="text-[#15803D] font-medium">
                                      · {s.autoFilledOff}
                                    </span>
                                  )}
                                  {item.lookupState === 'not_found' && (
                                    <span className="text-[#6B7280]">
                                      · {s.notFoundOnline}
                                    </span>
                                  )}
                                  {item.lookupState === 'network_error' && (
                                    <span className="text-[#B45309]">
                                      · {s.networkError}
                                    </span>
                                  )}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    value={item.name}
                                    onChange={(e) =>
                                      setQueue((prev) =>
                                        prev.map((q) =>
                                          q.key === item.key ? { ...q, name: e.target.value } : q
                                        )
                                      )
                                    }
                                    placeholder={s.bulkNamePlaceholder}
                                    className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-[#F4F6F8] border border-[#D1D5DB] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
                                  />
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={item.purchasePrice}
                                    onChange={(e) =>
                                      setQueue((prev) =>
                                        prev.map((q) =>
                                          q.key === item.key
                                            ? { ...q, purchasePrice: e.target.value }
                                            : q
                                        )
                                      )
                                    }
                                    placeholder={s.bulkCostPlaceholder}
                                    className="px-2.5 py-1.5 text-xs font-mono bg-[#F4F6F8] border border-[#D1D5DB] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
                                  />
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="text-sm font-semibold text-[#111827] truncate">
                                  {item.name}
                                </div>
                                <div className="text-xs text-[#6B7280] font-mono">
                                  {s.bulkExistingBadge} · ₹{Number(item.purchasePrice || 0).toFixed(2)} /{' '}
                                  {item.existingProduct?.unit}
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="inline-flex items-center border border-[#D1D5DB] rounded-lg overflow-hidden bg-white">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                setQueue((prev) =>
                                  prev
                                    .map((q) =>
                                      q.key === item.key ? { ...q, qty: q.qty - 1 } : q
                                    )
                                    .filter((q) => q.qty > 0)
                                )
                              }
                              className="p-1.5 text-[#374151] hover:bg-[#F4F6F8] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono font-bold tabular-nums text-[#111827]">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                setQueue((prev) =>
                                  prev.map((q) =>
                                    q.key === item.key ? { ...q, qty: q.qty + 1 } : q
                                  )
                                )
                              }
                              className="p-1.5 text-[#374151] hover:bg-[#F4F6F8] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label="Remove item"
                            onClick={() =>
                              setQueue((prev) => prev.filter((q) => q.key !== item.key))
                            }
                            className="p-1.5 text-[#6B7280] hover:text-[#DC2626] hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Pinned Bottom Footer */}
        {mode === 'bulk' ? (
          <>
            {bulkError && (
              <div className="px-4 py-2 text-xs font-medium text-[#DC2626] bg-red-50 border-t border-[#FCA5A5] shrink-0">
                {bulkError}
              </div>
            )}

            <div className="px-4 py-3 border-t border-[#D1D5DB] bg-white flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="text-xs sm:text-sm font-semibold text-[#111827] tabular-nums">
                {s.bulkSummary(totals.items, totals.units)}
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="ds-btn min-h-[44px] flex-1 sm:flex-initial px-3.5 py-2 text-xs font-semibold text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {s.closeManual}
                </button>
                <button
                  type="button"
                  disabled={bulkSaving || queue.length === 0}
                  onClick={() => void handleSaveBulk()}
                  className="ds-btn min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {bulkSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {bulkSaving ? s.bulkSaving : s.bulkSaveAll}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="px-4 py-3 border-t border-[#D1D5DB] bg-white flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="ds-btn min-h-[44px] w-full sm:w-auto px-5 py-2 text-sm font-semibold text-[#111827] bg-[#F4F6F8] hover:bg-[#E5E7EB] border border-[#D1D5DB] rounded-lg cursor-pointer"
            >
              {s.closeManual}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
