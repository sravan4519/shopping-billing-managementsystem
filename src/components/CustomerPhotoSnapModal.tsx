import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Camera,
  Check,
  ExternalLink,
  ImageUp,
  Loader2,
  RefreshCw,
  SwitchCamera,
  X,
} from 'lucide-react';
import { UDHAAR_PHOTO_I18N } from '../i18n/udhaarPhotoTranslations';
import { CameraErrorType, isLikelyInIframe, stopMediaStream } from '../lib/barcodeLookup';
import {
  captureVideoFrameForCustomer,
  compressCustomerAvatar,
  compressPhotoForFaceCheck,
  ScannedLabelImage,
} from '../lib/imageUtils';
import { AppLanguage } from '../types/shop';

type FacingMode = 'environment' | 'user';
type ModalPhase = 'camera' | 'checking' | 'verified' | 'rejected';

interface CustomerPhotoSnapModalProps {
  open: boolean;
  language: AppLanguage;
  onClose: () => void;
  onVerified: (avatarDataUrl: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

function classifyCameraError(err: unknown): CameraErrorType {
  const inIframe = isLikelyInIframe();
  const name = (err as { name?: string })?.name?.toLowerCase() || '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (
    msg.includes('policy') ||
    msg.includes('disallowed') ||
    msg.includes('iframe') ||
    (inIframe && (name.includes('notallowed') || name.includes('security') || msg.includes('denied')))
  ) {
    return 'blocked';
  }
  if (
    name.includes('notallowed') ||
    name.includes('security') ||
    msg.includes('permission') ||
    msg.includes('denied')
  ) {
    return 'permission';
  }
  if (name.includes('notfound') || msg.includes('no camera') || msg.includes('device')) {
    return 'no_camera';
  }
  if (msg.includes('not supported') || msg.includes('insecure')) {
    return 'unsupported';
  }
  return 'generic';
}

async function requestPortraitStream(
  facing: FacingMode
): Promise<{ stream: MediaStream | null; errorType?: CameraErrorType; actualFacing?: FacingMode }> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return { stream: null, errorType: 'unsupported' };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facing },
        width: { ideal: 720 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    const reportedFacing = stream.getVideoTracks()[0]?.getSettings?.().facingMode;
    const actualFacing: FacingMode =
      reportedFacing === 'user' || reportedFacing === 'environment' ? reportedFacing : facing;
    return { stream, actualFacing };
  } catch (firstErr) {
    const firstType = classifyCameraError(firstErr);
    if (firstType === 'blocked' || firstType === 'permission' || firstType === 'unsupported') {
      return { stream: null, errorType: firstType };
    }
    try {
      const fallback = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing },
        audio: false,
      });
      return { stream: fallback, actualFacing: facing };
    } catch (secondErr) {
      const secondType = classifyCameraError(secondErr);
      if (secondType === 'blocked' || secondType === 'permission' || secondType === 'unsupported') {
        return { stream: null, errorType: secondType };
      }
      try {
        const basic = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        return { stream: basic, actualFacing: facing };
      } catch (thirdErr) {
        return { stream: null, errorType: classifyCameraError(thirdErr) };
      }
    }
  }
}

export const CustomerPhotoSnapModal: React.FC<CustomerPhotoSnapModalProps> = ({
  open,
  language,
  onClose,
  onVerified,
  onNotify,
}) => {
  const s = UDHAAR_PHOTO_I18N[language];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef(false);
  const attemptRef = useRef(0);
  const autoCloseTimerRef = useRef<number | null>(null);
  const onVerifiedRef = useRef(onVerified);
  const onCloseRef = useRef(onClose);
  const onNotifyRef = useRef(onNotify);
  onVerifiedRef.current = onVerified;
  onCloseRef.current = onClose;
  onNotifyRef.current = onNotify;

  const [facing, setFacing] = useState<FacingMode>('environment');
  const [phase, setPhase] = useState<ModalPhase>('camera');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [cameraErrorType, setCameraErrorType] = useState<CameraErrorType | null>(null);
  const [cameraErrorText, setCameraErrorText] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rejectMessage, setRejectMessage] = useState<string>('');
  const [switchingCamera, setSwitchingCamera] = useState(false);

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

  const clearAutoCloseTimer = useCallback(() => {
    if (autoCloseTimerRef.current !== null) {
      window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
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
  }, []);

  const startCamera = useCallback(
    async (targetFacing: FacingMode) => {
      const myAttempt = ++attemptRef.current;
      stopStream();
      if (!activeRef.current) return;

      setPhase('camera');
      setCameraState('starting');
      setCameraErrorType(null);
      setCameraErrorText('');
      setRejectMessage('');
      setPreviewUrl('');

      const res = await requestPortraitStream(targetFacing);
      if (!activeRef.current || myAttempt !== attemptRef.current) {
        stopMediaStream(res.stream);
        return;
      }

      if (!res.stream) {
        const errType = res.errorType || 'generic';
        setCameraState('error');
        setCameraErrorType(errType);
        setCameraErrorText(getErrorText(errType));
        return;
      }

      streamRef.current = res.stream;
      if (res.actualFacing) {
        setFacing(res.actualFacing);
      }

      let video = videoRef.current;
      for (let i = 0; i < 12 && !video && activeRef.current && myAttempt === attemptRef.current; i += 1) {
        await new Promise((r) => window.requestAnimationFrame(r));
        video = videoRef.current;
      }

      if (!activeRef.current || myAttempt !== attemptRef.current || !video) {
        stopMediaStream(res.stream);
        if (streamRef.current === res.stream) streamRef.current = null;
        return;
      }

      video.srcObject = res.stream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;

      try {
        await video.play();
      } catch {
        await new Promise<void>((resolve) => {
          const done = () => {
            video?.removeEventListener('loadedmetadata', done);
            resolve();
          };
          video?.addEventListener('loadedmetadata', done, { once: true });
          window.setTimeout(done, 1000);
        });
        try {
          await video.play();
        } catch {
          // Allow active stream display even if autoplay promise defers
        }
      }

      if (!activeRef.current || myAttempt !== attemptRef.current) {
        return;
      }

      setCameraState('active');
    },
    [getErrorText, stopStream]
  );

  // Body scroll lock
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

  // Modal lifecycle & guaranteed cleanup
  useEffect(() => {
    if (!open) {
      activeRef.current = false;
      attemptRef.current += 1;
      clearAutoCloseTimer();
      stopStream();
      return;
    }

    activeRef.current = true;
    clearAutoCloseTimer();
    setFacing('environment');
    setPreviewUrl('');
    setRejectMessage('');
    setPhase('camera');
    void startCamera('environment');

    return () => {
      activeRef.current = false;
      attemptRef.current += 1;
      clearAutoCloseTimer();
      stopStream();
    };
  }, [open, startCamera, stopStream, clearAutoCloseTimer]);

  const handleClose = useCallback(() => {
    activeRef.current = false;
    attemptRef.current += 1;
    clearAutoCloseTimer();
    stopStream();
    onCloseRef.current();
  }, [clearAutoCloseTimer, stopStream]);

  const verifyCapturedImage = useCallback(
    async (avatarDataUrl: string, checkPayload: ScannedLabelImage) => {
      const myAttempt = ++attemptRef.current;
      clearAutoCloseTimer();
      stopStream();

      setPreviewUrl(avatarDataUrl);
      setRejectMessage('');
      setPhase('checking');

      try {
        const res = await fetch('/api/udhaar/verify-human', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: checkPayload.base64Data,
            mimeType: checkPayload.mimeType,
            language,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          isHuman?: boolean;
          faceCount?: number;
          reason?: string;
          error?: string;
        };

        if (!activeRef.current || myAttempt !== attemptRef.current) return;

        if (!res.ok) {
          setRejectMessage(data.error || s.verifyFailed);
          setPhase('rejected');
          return;
        }

        if (!data.isHuman || (data.faceCount ?? 0) < 1) {
          setRejectMessage(data.reason ? `${data.reason} ${s.notHuman}` : s.notHuman);
          setPhase('rejected');
          return;
        }

        setPhase('verified');
        onNotifyRef.current(s.verified, 'success');
        autoCloseTimerRef.current = window.setTimeout(() => {
          autoCloseTimerRef.current = null;
          if (!activeRef.current || myAttempt !== attemptRef.current) return;
          stopStream();
          onVerifiedRef.current(avatarDataUrl);
          onCloseRef.current();
        }, 420);
      } catch (err) {
        if (!activeRef.current || myAttempt !== attemptRef.current) return;
        setRejectMessage(err instanceof Error ? err.message : s.verifyFailed);
        setPhase('rejected');
      }
    },
    [clearAutoCloseTimer, language, s.notHuman, s.verified, s.verifyFailed, stopStream]
  );

  const handleSnapPhoto = () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'active') return;
    try {
      const captured = captureVideoFrameForCustomer(video, { mirror: facing === 'user' });
      void verifyCapturedImage(captured.avatarDataUrl, captured.checkPayload);
    } catch (err) {
      stopStream();
      setRejectMessage(err instanceof Error ? err.message : s.verifyFailed);
      setPhase('rejected');
    }
  };

  const handleSwitchCamera = async () => {
    if (switchingCamera || phase !== 'camera') return;
    setSwitchingCamera(true);
    const nextFacing: FacingMode = facing === 'environment' ? 'user' : 'environment';
    setFacing(nextFacing);
    try {
      await startCamera(nextFacing);
    } finally {
      if (activeRef.current) {
        setSwitchingCamera(false);
      }
    }
  };

  const handleGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const myAttempt = ++attemptRef.current;
    clearAutoCloseTimer();
    stopStream();
    setRejectMessage('');
    setPhase('checking');

    try {
      const [checkPayload, avatarDataUrl] = await Promise.all([
        compressPhotoForFaceCheck(file),
        compressCustomerAvatar(file),
      ]);
      if (!activeRef.current || myAttempt !== attemptRef.current) return;
      await verifyCapturedImage(avatarDataUrl, checkPayload);
    } catch (err) {
      if (!activeRef.current || myAttempt !== attemptRef.current) return;
      setRejectMessage(err instanceof Error ? err.message : s.verifyFailed);
      setPhase('rejected');
    }
  };

  const handleRetake = () => {
    clearAutoCloseTimer();
    void startCamera(facing);
  };

  const showOpenInNewTab =
    typeof window !== 'undefined' && (cameraErrorType === 'blocked' || isLikelyInIframe());

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-6 bg-black/50 ds-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={s.modalTitle}
    >
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleGallerySelect(e)}
        className="hidden"
      />

      <div className="ds-modal-panel w-full max-w-sm max-h-[90dvh] flex flex-col bg-white border border-[#D1D5DB] rounded-2xl overflow-hidden shadow-2xl my-auto">
        {/* Pinned Header */}
        <div className="px-4 py-3 border-b border-[#D1D5DB] bg-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#111827] truncate">
              {s.modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={s.close}
            className="w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#4B5563] hover:text-[#111827] hover:bg-[#F4F6F8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 bg-[#F4F6F8] space-y-3.5">
          {phase === 'camera' && cameraState === 'error' ? (
            <div className="rounded-xl bg-white border border-[#D1D5DB] p-5 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#111827]">
                  {s.cameraUnavailableTitle}
                </p>
                {cameraErrorText && (
                  <p className="text-xs text-[#6B7280] leading-relaxed">{cameraErrorText}</p>
                )}
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="ds-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl cursor-pointer"
                >
                  <ImageUp className="w-4 h-4" />
                  <span>{s.chooseFromGallery}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void startCamera(facing)}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] rounded-xl cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{s.retryCamera}</span>
                </button>
              </div>
              {showOpenInNewTab && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#115E59] underline underline-offset-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{s.openInNewTab}</span>
                </a>
              )}
            </div>
          ) : phase === 'camera' ? (
            <>
              {/* Live camera stage with subtle circular face-guide */}
              <div className="relative w-full aspect-square max-h-[300px] mx-auto rounded-2xl overflow-hidden bg-[#111827] border border-[#D1D5DB]">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${facing === 'user' ? 'scale-x-[-1]' : ''}`}
                />

                {cameraState === 'active' && (
                  <>
                    {/* Circular face-guide ring with subtle vignette */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div
                        className="w-[68%] h-[68%] rounded-full border-2 border-dashed border-white/90"
                        style={{ boxShadow: '0 0 0 999px rgba(17, 24, 39, 0.34)' }}
                      />
                    </div>

                    {/* Switch Camera chip */}
                    <button
                      type="button"
                      disabled={switchingCamera}
                      onClick={() => void handleSwitchCamera()}
                      aria-label={s.switchCamera}
                      className="absolute top-2.5 right-2.5 min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-black/55 hover:bg-black/75 border border-white/25 rounded-full backdrop-blur-xs cursor-pointer disabled:opacity-60"
                    >
                      <SwitchCamera className="w-3.5 h-3.5 shrink-0" />
                      <span>{s.switchCamera}</span>
                    </button>

                    {/* Helper caption */}
                    <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 text-white text-[11px] font-medium whitespace-nowrap">
                      {s.guideHint}
                    </div>
                  </>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 bg-white flex flex-col items-center justify-center gap-2 text-[#374151] p-4 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
                    <p className="text-xs font-medium">{s.startingCamera}</p>
                  </div>
                )}
              </div>

              {/* Primary thumb-friendly Snap Photo shutter button */}
              <button
                type="button"
                disabled={cameraState !== 'active' || switchingCamera}
                onClick={handleSnapPhoto}
                className="ds-btn w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-base font-bold text-white bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] rounded-xl cursor-pointer disabled:opacity-55 shadow-sm"
              >
                <Camera className="w-5 h-5 shrink-0" />
                <span>{s.snapPhoto}</span>
              </button>

              {/* Small secondary Gallery fallback + iframe hint */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#0F766E] bg-white hover:bg-[#F0FDFA] border border-[#D1D5DB] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <ImageUp className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>{s.chooseFromGallery}</span>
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
          ) : (
            /* Checking / Verified / Rejected state with circular preview */
            <div className="bg-white border border-[#D1D5DB] rounded-2xl p-5 flex flex-col items-center text-center space-y-4">
              <div className="relative w-36 h-36 rounded-full overflow-hidden border-2 border-[#D1D5DB] bg-[#F4F6F8] flex items-center justify-center shrink-0">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Customer snap preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-8 h-8 text-[#9CA3AF]" />
                )}

                {phase === 'checking' && (
                  <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center gap-1.5 text-white p-2">
                    <Loader2 className="w-7 h-7 animate-spin" />
                  </div>
                )}

                {phase === 'verified' && (
                  <div className="absolute inset-0 bg-[#15803D]/35 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#15803D] text-white flex items-center justify-center shadow-lg">
                      <Check className="w-7 h-7" />
                    </div>
                  </div>
                )}

                {phase === 'rejected' && (
                  <div className="absolute inset-0 bg-[#DC2626]/25 flex items-center justify-center">
                    <div className="w-11 h-11 rounded-full bg-[#DC2626] text-white flex items-center justify-center shadow-md">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                  </div>
                )}
              </div>

              {phase === 'checking' && (
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
                  <span>{s.checkingFace}</span>
                </div>
              )}

              {phase === 'verified' && (
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#15803D]">
                  <Check className="w-4 h-4" />
                  <span>{s.verified}</span>
                </div>
              )}

              {phase === 'rejected' && (
                <div className="w-full space-y-3">
                  <div
                    role="alert"
                    className="flex items-start gap-2 text-left px-3 py-2.5 text-xs font-medium text-[#DC2626] bg-red-50 border border-[#FCA5A5] rounded-xl leading-snug"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{rejectMessage || s.notHuman}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="ds-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{s.retakeSnap}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4B5563] hover:text-[#0F766E] bg-white border border-[#D1D5DB] rounded-xl cursor-pointer"
                  >
                    <ImageUp className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>{s.chooseFromGallery}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="px-4 py-2.5 border-t border-[#D1D5DB] bg-white flex justify-end shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#374151] bg-[#F4F6F8] hover:bg-[#E5E7EB] border border-[#D1D5DB] rounded-lg cursor-pointer"
          >
            {s.cancel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
