import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  UploadCloud,
  FileImage,
  X,
  AlertCircle,
  Loader2,
  RefreshCw,
  WifiOff,
  AlertTriangle,
  FileWarning,
  CheckCircle2,
  ArrowRight,
  Layers,
  ShieldAlert,
  Car,
  Video,
  Camera,
} from 'lucide-react';
import { AssessmentResponse, NonVehicleErrorDetail, VehicleCategory } from '../types';
import { uploadAssessmentImage, uploadAssessmentVideo, API_BASE_URL, isNonVehicleError } from '../api';
import { SpotlightCard } from './motion';

interface NewInspectionViewProps {
  onAssessmentComplete: (
    result: AssessmentResponse,
    vehicleInfo: { id: string; makeModel: string; category: VehicleCategory; previewUrl?: string }
  ) => void;
  onCancel: () => void;
  initialFile?: File | null;
}

export interface InspectionErrorState {
  category: 'invalid_file' | 'http_400' | 'http_503' | 'connection_error' | 'non_vehicle' | 'generic';
  title: string;
  message: string;
  statusCode?: number;
  nonVehicleData?: NonVehicleErrorDetail;
}

export const NewInspectionView: React.FC<NewInspectionViewProps> = ({
  onAssessmentComplete,
  onCancel,
  initialFile,
}) => {
  const [mediaMode, setMediaMode] = useState<'photo' | 'video' | 'camera'>('photo');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<InspectionErrorState | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoStreamRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoStreamRef.current) {
      videoStreamRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoStreamRef.current) {
        videoStreamRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err: any) {
      console.error('Camera access failed:', err);
      setCameraError(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : 'Failed to access camera stream: ' + (err.message || 'Unknown error')
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (cameraActive && mediaStreamRef.current && videoStreamRef.current) {
      videoStreamRef.current.srcObject = mediaStreamRef.current;
    }
  }, [cameraActive]);

  const handleModeSwitch = (mode: 'photo' | 'video' | 'camera') => {
    if (submitting || mode === mediaMode) return;
    stopCamera();
    setMediaMode(mode);
    setFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setErrorState(null);
    if (mode === 'camera') {
      startCamera();
    }
  };

  const capturePhoto = () => {
    if (!videoStreamRef.current) return;
    const video = videoStreamRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `live_capture_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopCamera();
        validateAndSetFile(capturedFile, 'photo');
      },
      'image/jpeg',
      0.95
    );
  };

  const validateAndSetFile = (selectedFile: File, overrideMode?: 'photo' | 'video') => {
    const activeMode = overrideMode || mediaMode;
    if (selectedFile.size === 0) {
      setErrorState({
        category: 'invalid_file',
        title: 'Empty File (0 Bytes)',
        message: `File "${selectedFile.name}" is empty (0 bytes). Please select a valid ${
          activeMode === 'video' ? 'walkaround video' : 'vehicle photograph'
        }.`,
      });
      return false;
    }

    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    if (activeMode === 'photo') {
      const validPhotoExts = ['jpg', 'jpeg', 'png', 'webp'];
      const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      const isValid = validMimes.includes(selectedFile.type) || validPhotoExts.includes(ext);
      if (!isValid) {
        setErrorState({
          category: 'invalid_file',
          title: 'Unsupported Image Format',
          message: `File "${selectedFile.name}" is unsupported. Accepted formats: JPEG, PNG, or WebP.`,
        });
        return false;
      }
    } else {
      const validVideoExts = ['mp4', 'mov', 'webm', 'avi', 'mkv'];
      const validVideoMimes = [
        'video/mp4',
        'video/quicktime',
        'video/webm',
        'video/x-msvideo',
        'video/x-matroska',
        'video/avi',
      ];
      const isValid = validVideoMimes.includes(selectedFile.type) || validVideoExts.includes(ext);
      if (!isValid) {
        setErrorState({
          category: 'invalid_file',
          title: 'Unsupported Video Format',
          message: `File "${selectedFile.name}" is unsupported. Accepted walkaround formats: MP4, MOV, WebM, AVI, or MKV.`,
        });
        return false;
      }
    }

    const maxBytes = 50 * 1024 * 1024;
    if (selectedFile.size > maxBytes) {
      setErrorState({
        category: 'invalid_file',
        title: 'File Size Exceeded',
        message: `File size (${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB) exceeds 50 MB maximum threshold.`,
      });
      return false;
    }

    setErrorState(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(selectedFile);
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return true;
  };

  useEffect(() => {
    if (initialFile) {
      const ext = initialFile.name.split('.').pop()?.toLowerCase() || '';
      const isVid = ['mp4', 'mov', 'webm', 'avi', 'mkv'].includes(ext) || initialFile.type.startsWith('video/');
      const detectedMode = isVid ? 'video' : 'photo';
      setMediaMode(detectedMode);
      validateAndSetFile(initialFile, detectedMode);
    }
  }, [initialFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (submitting) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!submitting) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const removeImage = () => {
    if (submitting) return;
    setFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setErrorState(null);
  };

  const executeAssessment = async () => {
    if (submitting) return;

    if (!file) {
      setErrorState({
        category: 'invalid_file',
        title: mediaMode === 'video' ? 'Walkaround Video Required' : 'Vehicle Photograph Required',
        message: `Please attach a vehicle ${mediaMode === 'video' ? 'walkaround video (.mp4, .mov, etc.)' : 'damage photograph'} before initiating inspection.`,
      });
      return;
    }

    try {
      setSubmitting(true);
      setErrorState(null);

      const result =
        mediaMode === 'video'
          ? await uploadAssessmentVideo(file, 'auto')
          : await uploadAssessmentImage(file, 'auto');

      if (!result || !result.predicted_class) {
        throw new Error('Inference response missing predicted severity class.');
      }

      const detectedId = result.detected_registration || result.vehicle_id || 'IND-AUTO';
      const detectedMakeModel = result.matched_catalog_vehicle || result.vehicle_make_model || 'Detected Vehicle';
      const detectedCat = (result.detected_segment || result.vehicle_category || 'sedan') as VehicleCategory;

      onAssessmentComplete(result, {
        id: detectedId,
        makeModel: detectedMakeModel,
        category: detectedCat,
        previewUrl: previewUrl || undefined,
      });
    } catch (err: any) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;

      if (isNonVehicleError(err) || (status === 422 && detail?.error_code === 'NON_VEHICLE_IMAGE')) {
        const nonVeh = (detail || {}) as NonVehicleErrorDetail;
        setErrorState({
          category: 'non_vehicle',
          statusCode: 422,
          title: 'No Vehicle Detected',
          message:
            nonVeh.message ||
            'No motor vehicle detected in the uploaded image. Please upload a clear photograph of a car or damaged vehicle panel.',
          nonVehicleData: nonVeh,
        });
      } else if (status === 400) {
        setErrorState({
          category: 'http_400',
          statusCode: 400,
          title: 'Image Validation Error (HTTP 400)',
          message:
            detail ||
            'The uploaded image was rejected by the inspection server. Ensure valid resolution (minimum 32×32) and uncorrupted file data.',
        });
      } else if (status === 503) {
        setErrorState({
          category: 'http_503',
          statusCode: 503,
          title: 'Model Service Unavailable (HTTP 503)',
          message:
            detail ||
            'The MobileNetV2 damage detection service is currently unavailable. Ensure model weights are loaded on the backend.',
        });
      } else if (err?.code === 'ERR_NETWORK' || !err?.response) {
        setErrorState({
          category: 'connection_error',
          title: 'FastAPI Backend Connection Failure',
          message: `Unable to reach inference API at ${API_BASE_URL}. Verify backend service is listening on port 8000.`,
        });
      } else {
        setErrorState({
          category: 'generic',
          statusCode: status,
          title: `Inspection Error ${status ? `(HTTP ${status})` : ''}`,
          message:
            detail ||
            err?.message ||
            'An unexpected failure occurred during assessment pipeline execution.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeAssessment();
  };

  const renderErrorIcon = () => {
    switch (errorState?.category) {
      case 'non_vehicle':
        return <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />;
      case 'connection_error':
        return <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case 'http_503':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case 'invalid_file':
        return <FileWarning className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />;
      default:
        return <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Workspace Header */}
      <SpotlightCard className="p-6 sm:p-8 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[#86868B] border border-white/[0.08]">
                INSPECTION INGESTION STUDIO
              </span>
              <span className="text-white/20">•</span>
              <span className="text-xs text-[#86868B] font-mono">Input: 224×224 RGB Float32</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              New Vehicle Inspection
            </h2>
            <p className="text-xs sm:text-sm text-[#86868B]">
              Ingest genuine vehicle damage photography or video for 3-stage computer vision diagnosis.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="text-xs text-[#86868B] hover:text-white font-medium px-4 py-2 rounded-full border border-white/10 hover:bg-white/[0.06] disabled:opacity-50 self-start sm:self-center transition-all"
          >
            Cancel Inspection
          </button>
        </div>

        {/* Workflow Breadcrumb Strip */}
        <div className="pt-6 mt-6 border-t border-white/[0.06] grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-mono">
          <div className="flex items-center gap-2 text-[#2997FF] font-semibold">
            <span className="w-5 h-5 rounded-full bg-[#2997FF]/15 border border-[#2997FF]/30 flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Media Ingestion</span>
          </div>
          <div className="flex items-center gap-2 text-[#86868B]">
            <span className="w-5 h-5 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Subject Gating</span>
          </div>
          <div className="flex items-center gap-2 text-[#86868B]">
            <span className="w-5 h-5 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[10px]">
              3
            </span>
            <span>MobileNetV2 CNN</span>
          </div>
          <div className="flex items-center gap-2 text-[#86868B]">
            <span className="w-5 h-5 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[10px]">
              4
            </span>
            <span>181-Car Cost ML</span>
          </div>
        </div>
      </SpotlightCard>

      {/* Main Image-First Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Apple Segmented Control */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] backdrop-blur-xl w-fit">
          {[
            { id: 'photo', label: 'Single Photo', icon: FileImage },
            { id: 'video', label: 'Walkaround Video', icon: Video, badge: 'OpenCV' },
            { id: 'camera', label: 'Live Camera', icon: Camera, badge: 'Capture' },
          ].map((tab) => {
            const isActive = mediaMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeSwitch(tab.id as any)}
                disabled={submitting}
                className={`relative px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors select-none ${
                  isActive ? 'text-white' : 'text-[#86868B] hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="media-mode-active"
                    className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/[0.15] shadow-[0_2px_12px_rgba(0,0,0,0.5)]"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <tab.icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{tab.label}</span>
                {tab.badge && (
                  <span className="relative z-10 text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-white/[0.15] text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Primary Column: Ingestion Viewport (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <SpotlightCard className="p-6 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#86868B] flex items-center gap-2">
                  {mediaMode === 'video' ? (
                    <Video className="w-4 h-4 text-[#2997FF]" />
                  ) : mediaMode === 'camera' ? (
                    <Camera className="w-4 h-4 text-[#2997FF]" />
                  ) : (
                    <FileImage className="w-4 h-4 text-[#2997FF]" />
                  )}
                  {mediaMode === 'video'
                    ? 'Walkaround Video Ingestion'
                    : mediaMode === 'camera'
                    ? 'Live Camera Viewfinder'
                    : 'Vehicle Photograph Ingestion'}
                </span>
                <span className="text-[11px] font-mono text-[#86868B]/80">
                  {mediaMode === 'video'
                    ? 'MP4, MOV, WebM (Max 50MB)'
                    : mediaMode === 'camera'
                    ? 'Device MediaStream API'
                    : 'JPEG, PNG, WebP (Max 50MB)'}
                </span>
              </div>

              {!previewUrl ? (
                mediaMode === 'camera' ? (
                  <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black min-h-[320px] max-h-[420px] flex flex-col items-center justify-center p-2 space-y-4">
                    {cameraError ? (
                      <div className="p-6 text-center space-y-3 max-w-sm">
                        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
                        <h4 className="text-sm font-bold text-white">Camera Access Error</h4>
                        <p className="text-xs text-[#86868B] leading-relaxed">{cameraError}</p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-4 py-2 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold inline-flex items-center gap-2 transition-all"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Retry Camera Access</span>
                        </button>
                      </div>
                    ) : cameraActive ? (
                      <div className="relative w-full h-[320px] sm:h-[380px] rounded-xl overflow-hidden bg-black flex items-center justify-center">
                        <video
                          ref={videoStreamRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                        {/* Target Reticle Viewfinder */}
                        <div className="absolute inset-8 border border-white/20 rounded-2xl pointer-events-none flex items-center justify-center">
                          <div className="w-12 h-12 border-t-2 border-b-2 border-[#2997FF]/80 pointer-events-none" />
                          <div className="h-12 w-12 border-l-2 border-r-2 border-[#2997FF]/80 pointer-events-none absolute" />
                        </div>
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-[#30D158] flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#30D158] animate-pulse" />
                          Live Stream Active
                        </div>
                        {/* Camera Floating Controls */}
                        <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-3 px-4">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="px-6 py-2.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-bold shadow-[0_0_20px_rgba(41,151,255,0.4)] flex items-center gap-2 transition-all"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Capture Inspection Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="px-4 py-2 rounded-full bg-black/70 hover:bg-black text-[#86868B] hover:text-white text-xs font-medium border border-white/10 backdrop-blur-md transition-all"
                          >
                            Pause
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 text-center space-y-3">
                        <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-[#2997FF] flex items-center justify-center mx-auto">
                          <Camera className="w-7 h-7" />
                        </div>
                        <h4 className="text-sm font-semibold text-white">Live Camera Capture</h4>
                        <p className="text-xs text-[#86868B] max-w-sm mx-auto">
                          Take a photo directly from your device camera for real-time MobileNetV2 assessment.
                        </p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-5 py-2.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-[0_0_20px_rgba(41,151,255,0.4)] inline-flex items-center gap-2 transition-all"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Start Camera</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => !submitting && fileInputRef.current?.click()}
                    className={`relative rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all border-2 border-dashed bg-black/40 overflow-hidden group ${
                      isDragging
                        ? 'border-[#2997FF] bg-[#2997FF]/10 shadow-[0_0_35px_rgba(41,151,255,0.25)]'
                        : 'border-white/[0.12] hover:border-[#2997FF]/50 hover:bg-white/[0.02]'
                    } ${submitting ? 'pointer-events-none opacity-50' : ''}`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={
                        mediaMode === 'video'
                          ? 'video/mp4,video/quicktime,video/webm,video/x-msvideo,.mp4,.mov,.webm,.avi,.mkv'
                          : 'image/jpeg,image/png,image/webp'
                      }
                      onChange={handleFileChange}
                      disabled={submitting}
                      className="hidden"
                    />

                    {/* Corner Reticle Markers */}
                    <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-white/20 group-hover:border-[#2997FF] transition-colors pointer-events-none" />
                    <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-white/20 group-hover:border-[#2997FF] transition-colors pointer-events-none" />
                    <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-white/20 group-hover:border-[#2997FF] transition-colors pointer-events-none" />
                    <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-white/20 group-hover:border-[#2997FF] transition-colors pointer-events-none" />

                    <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-[#2997FF] flex items-center justify-center mx-auto mb-3.5 group-hover:scale-105 transition-all">
                      {mediaMode === 'video' ? (
                        <Video className="w-7 h-7 text-[#2997FF]" />
                      ) : (
                        <UploadCloud className="w-7 h-7 text-[#2997FF]" />
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-semibold text-white">
                      {mediaMode === 'video'
                        ? 'Drag and drop walkaround video here, or browse files'
                        : 'Drag and drop vehicle photograph here, or browse files'}
                    </h4>
                    <p className="text-xs text-[#86868B] mt-1.5 max-w-sm mx-auto leading-relaxed">
                      {mediaMode === 'video'
                        ? 'OpenCV extracts crisp keyframes using Laplacian variance filtering, rejecting motion blur.'
                        : 'Ensure the damaged panel or component is well-lit and centered for optimal MobileNetV2 feature extraction.'}
                    </p>

                    <div className="mt-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] text-[#86868B] text-[11px] font-mono border border-white/[0.08]">
                      <Layers className="w-3 h-3 text-[#2997FF]" />
                      <span>
                        {mediaMode === 'video'
                          ? 'Automated Temporal Keyframe Sampling (4-6 Bins)'
                          : 'Accepted: JPEG, PNG, WebP (Max 50MB)'}
                      </span>
                    </div>
                  </div>
                )
              ) : (
                <div className="space-y-3.5">
                  <div className="relative rounded-2xl overflow-hidden border border-white/[0.12] bg-black flex items-center justify-center min-h-[280px] max-h-[380px]">
                    {mediaMode === 'video' ? (
                      <video
                        src={previewUrl}
                        controls
                        className="max-h-[380px] w-full rounded-xl bg-black"
                      />
                    ) : (
                      <img
                        src={previewUrl}
                        alt="Vehicle preview"
                        className="max-h-[380px] w-full object-contain"
                      />
                    )}

                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-white/90">
                      {mediaMode === 'video' ? 'Walkaround Video Stream' : 'Input Tensor: 224×224 RGB'}
                    </div>

                    {!submitting && (
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-3 right-3 p-1.5 rounded-full bg-black/70 hover:bg-black text-white backdrop-blur-md transition-colors border border-white/10"
                        title="Remove file"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* File Metadata Strip */}
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0" />
                      <span className="font-medium text-white truncate font-mono">{file?.name}</span>
                      <span className="font-mono text-[#86868B] shrink-0 tabular-nums">
                        ({(file!.size / (1024 * 1024) > 1
                          ? `${(file!.size / (1024 * 1024)).toFixed(1)} MB`
                          : `${(file!.size / 1024).toFixed(1)} KB`)}
                        )
                      </span>
                    </div>

                    {!submitting && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs text-[#86868B] hover:text-white px-3 py-1 rounded-full border border-white/10 hover:bg-white/[0.04] font-medium transition-colors"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={removeImage}
                          className="text-xs text-rose-400 hover:text-rose-300 px-3 py-1 rounded-full border border-rose-500/30 hover:bg-rose-950/40 font-medium transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </SpotlightCard>
          </div>

          {/* Right Column: 3-Stage Pipeline Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <SpotlightCard className="p-6 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#2997FF]" />
                  3-Stage Automated Pipeline
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#2997FF]/15 border border-[#2997FF]/30 text-[#2997FF] font-semibold">
                  Autonomous
                </span>
              </div>

              <div className="space-y-3">
                {/* Stage 1 */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5 font-mono">
                      <span className="w-4 h-4 rounded-full bg-[#2997FF]/20 text-[#2997FF] flex items-center justify-center text-[10px]">
                        1
                      </span>
                      Stage 1: Vehicle Verification
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#86868B]">
                      VLM + Gate
                    </span>
                  </div>
                  <p className="text-[11px] text-[#86868B] leading-relaxed">
                    Verifies motor vehicle imagery, rejects non-vehicles (HTTP 422), identifies brand/model, and reads license plates.
                  </p>
                </div>

                {/* Stage 2 */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5 font-mono">
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-[#30D158] flex items-center justify-center text-[10px]">
                        2
                      </span>
                      Stage 2: Damage Severity & XAI
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-[#30D158]">
                      MobileNetV2
                    </span>
                  </div>
                  <p className="text-[11px] text-[#86868B] leading-relaxed">
                    Computes 4-tier softmax probabilities and generates OpenCV Grad-CAM heatmaps showing exact deformed panel pixels.
                  </p>
                </div>

                {/* Stage 3 */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5 font-mono">
                      <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">
                        3
                      </span>
                      Stage 3: 181-Car Cost ML
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300">
                      R² 0.999
                    </span>
                  </div>
                  <p className="text-[11px] text-[#86868B] leading-relaxed">
                    Forecasts Dealership vs Multibrand repair quotes across 181+ Indian catalog cars with a strict ₹0 Intact guarantee.
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* Loading Progress State */}
        {submitting && (
          <div className="relative p-6 rounded-2xl bg-[#050811] border border-[#2997FF]/40 space-y-4 overflow-hidden shadow-2xl">
            {/* Animated Laser Scanning Beam */}
            <div className="landing-scan-line" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-[#2997FF] animate-spin" />
                <div>
                  <h4 className="text-xs font-bold text-white">
                    Executing 3-Stage Computer Vision Pipeline...
                  </h4>
                  <p className="text-[11px] text-[#86868B]">
                    Streaming payload to FastAPI backend and evaluating 4-class damage severity.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#2997FF] bg-[#2997FF]/10 border border-[#2997FF]/30 px-3 py-1 rounded-full font-semibold">
                PIPELINE IN-FLIGHT
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[10px] text-[#86868B] font-mono pt-2 border-t border-white/[0.08]">
              <span>1. Verification & OCR</span>
              <span className="text-center">2. MobileNetV2 & Grad-CAM</span>
              <span className="text-right">3. 181-Car Cost Model</span>
            </div>
          </div>
        )}

        {/* Non-Vehicle Error Banner (HTTP 422 Shield) */}
        {errorState && !submitting && errorState.category === 'non_vehicle' && (
          <div className="p-6 rounded-2xl bg-[#050811] border border-amber-500/40 shadow-xl space-y-4 text-white">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    STAGE-1 GATE REJECTION (HTTP 422)
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-xs text-amber-300/80 font-mono">Pre-Classification Gate</span>
                  <h4 className="text-sm font-bold text-white w-full sm:w-auto">{errorState.title}</h4>
                </div>
                <p className="text-xs text-[#86868B] leading-relaxed">{errorState.message}</p>
              </div>
            </div>

            {/* Diagnostic Telemetry Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                <span className="text-[#86868B] block text-[10px] uppercase font-mono font-semibold">
                  Detected Subject (Top 1)
                </span>
                <span className="font-semibold text-amber-300 font-mono text-xs capitalize">
                  {errorState.nonVehicleData?.detected_subject || 'Unknown object'}
                </span>
                <span className="text-[10px] text-[#86868B] block font-mono">
                  Confidence: {((errorState.nonVehicleData?.detected_confidence ?? 0) * 100).toFixed(1)}%
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                <span className="text-[#86868B] block text-[10px] uppercase font-mono font-semibold">
                  Vehicle Probability Score
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-semibold text-rose-400 font-mono text-xs">
                    {((errorState.nonVehicleData?.vehicle_probability ?? 0) * 100).toFixed(2)}%
                  </span>
                  <span className="text-[10px] text-[#86868B] font-mono">/ 10.00% required</span>
                </div>
                <span className="text-[10px] text-rose-400/80 block font-mono">Below Gate Threshold</span>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                <span className="text-[#86868B] block text-[10px] uppercase font-mono font-semibold">
                  Gate Latency
                </span>
                <span className="font-semibold text-white font-mono text-xs">
                  {errorState.nonVehicleData?.gate_time_ms ?? 0} ms
                </span>
                <span className="text-[10px] text-[#86868B] block font-mono">MobileNetV2 ImageNet-1K</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  removeImage();
                  fileInputRef.current?.click();
                }}
                className="px-4 py-2 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-md flex items-center gap-2 transition-all"
              >
                <Car className="w-4 h-4" />
                <span>Choose a Vehicle Photo</span>
              </button>
            </div>
          </div>
        )}

        {/* Standard Error Notification Banner */}
        {errorState && !submitting && errorState.category !== 'non_vehicle' && (
          <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-800/60 shadow-lg space-y-3 text-white">
            <div className="flex items-start gap-3">
              {renderErrorIcon()}
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full bg-rose-900/60 text-rose-300 border border-rose-700/60">
                    {errorState.category.replace('_', ' ')}
                  </span>
                  <h4 className="text-xs font-bold text-white">{errorState.title}</h4>
                </div>
                <p className="text-xs text-white/70 leading-relaxed">{errorState.message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
              {file && (
                <button
                  type="button"
                  onClick={executeAssessment}
                  className="px-3.5 py-1.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Pipeline</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  removeImage();
                  fileInputRef.current?.click();
                }}
                className="px-3.5 py-1.5 rounded-full border border-white/10 hover:bg-white/[0.04] text-xs font-medium text-[#86868B] hover:text-white transition-all"
              >
                Choose Different Photograph
              </button>
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="px-5 py-2.5 rounded-full border border-white/10 hover:bg-white/[0.04] text-xs font-medium text-[#86868B] hover:text-white transition-all disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!file || submitting}
            className="px-6 py-3 rounded-full bg-[#2997FF] hover:bg-[#0077ED] disabled:bg-white/10 disabled:text-[#86868B]/40 text-white text-xs font-semibold shadow-[0_0_25px_rgba(41,151,255,0.4)] transition-all flex items-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>
                  {mediaMode === 'video'
                    ? 'Processing Video (Keyframes & Grad-CAM)...'
                    : 'Evaluating Image...'}
                </span>
              </>
            ) : (
              <>
                <span>
                  {mediaMode === 'video'
                    ? 'Execute OpenCV Walkaround Assessment'
                    : 'Execute Deep Learning Assessment'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewInspectionView;
