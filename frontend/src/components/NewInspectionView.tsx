import React, { useState, useRef, useEffect } from 'react';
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
  Shield,
  Layers,
  ShieldAlert,
  Car,
  Video,
  Camera,
} from 'lucide-react';
import { AssessmentResponse, NonVehicleErrorDetail, VehicleCategory } from '../types';
import { uploadAssessmentImage, uploadAssessmentVideo, API_BASE_URL, isNonVehicleError } from '../api';

interface NewInspectionViewProps {
  onAssessmentComplete: (
    result: AssessmentResponse,
    vehicleInfo: { id: string; makeModel: string; category: VehicleCategory; previewUrl?: string }
  ) => void;
  onCancel: () => void;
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

  // Clean up object URLs and camera stream on unmount or file replacement
  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Connect stream to video element when camera becomes active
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
        validateAndSetFile(capturedFile);
      },
      'image/jpeg',
      0.95
    );
  };

  const validateAndSetFile = (selectedFile: File) => {
    // 1. Client-side empty file validation
    if (selectedFile.size === 0) {
      setErrorState({
        category: 'invalid_file',
        title: 'Empty File (0 Bytes)',
        message: `File "${selectedFile.name}" is empty (0 bytes). Please select a valid ${
          mediaMode === 'video' ? 'walkaround video' : 'vehicle photograph'
        }.`,
      });
      return false;
    }

    // 2. Format validation
    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    if (mediaMode === 'photo') {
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

    // 3. Client-side size limit validation (max 50 MB)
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
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Workspace Header */}
      <div className="surface-card rounded-2xl p-6 sm:p-7 border border-white/10 bg-[#121924] relative overflow-hidden">
        {/* Subtle radial glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-cobalt-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white/10 text-white/80 border border-white/15">
                INSPECTION INGESTION TERMINAL
              </span>
              <span className="text-white/20">•</span>
              <span className="text-xs text-white/50 font-mono">Input: 224×224 RGB Float32</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              New Vehicle Damage Inspection
            </h2>
            <p className="text-xs text-white/60">
              Attach genuine vehicle damage imagery for deep learning severity diagnosis and benchmarked repair economics.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="text-xs text-white/70 hover:text-white font-medium px-3.5 py-1.5 rounded-xl border border-white/15 hover:bg-white/5 disabled:opacity-50 self-start sm:self-center transition-colors"
          >
            Cancel Inspection
          </button>
        </div>

        {/* Workflow Breadcrumb Strip */}
        <div className="relative z-10 pt-5 mt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
          <div className="flex items-center gap-2 text-cobalt-400 font-semibold">
            <span className="w-4 h-4 rounded-full bg-cobalt-500/20 border border-cobalt-400 flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Photograph Ingestion</span>
          </div>
          <div className="flex items-center gap-2 text-white/40">
            <span className="w-4 h-4 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Tensor Preprocessing</span>
          </div>
          <div className="flex items-center gap-2 text-white/40">
            <span className="w-4 h-4 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px]">
              3
            </span>
            <span>4-Tier Softmax</span>
          </div>
          <div className="flex items-center gap-2 text-white/40">
            <span className="w-4 h-4 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px]">
              4
            </span>
            <span>Repair Economics</span>
          </div>
        </div>
      </div>

      {/* Main Image-First Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Inspection Media Mode Switcher */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#121924] border border-white/10 w-fit">
          <button
            type="button"
            onClick={() => handleModeSwitch('photo')}
            disabled={submitting}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              mediaMode === 'photo'
                ? 'bg-cobalt-600 text-white shadow-lg shadow-cobalt-600/30'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <FileImage className="w-4 h-4" />
            <span>Single Photo Inspection</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('video')}
            disabled={submitting}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              mediaMode === 'video'
                ? 'bg-cobalt-600 text-white shadow-lg shadow-cobalt-600/30'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>OpenCV Walkaround Video</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/20 text-white font-normal">
              Laplacian
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('camera')}
            disabled={submitting}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              mediaMode === 'camera'
                ? 'bg-cobalt-600 text-white shadow-lg shadow-cobalt-600/30'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Live Camera</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/20 text-white font-normal">
              Capture
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Primary Column: Image/Video Upload & Preview (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="surface-card rounded-2xl p-6 border border-white/10 bg-[#121924] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
                  {mediaMode === 'video' ? (
                    <Video className="w-4 h-4 text-cobalt-400" />
                  ) : mediaMode === 'camera' ? (
                    <Camera className="w-4 h-4 text-cobalt-400" />
                  ) : (
                    <FileImage className="w-4 h-4 text-cobalt-400" />
                  )}
                  {mediaMode === 'video'
                    ? 'Walkaround Video Ingestion'
                    : mediaMode === 'camera'
                    ? 'Live Camera Viewfinder'
                    : 'Vehicle Photograph Ingestion'}
                </span>
                <span className="text-[11px] font-mono text-white/40">
                  {mediaMode === 'video'
                    ? 'MP4, MOV, WebM, AVI (Max 50MB)'
                    : mediaMode === 'camera'
                    ? 'Browser MediaStream API'
                    : 'JPEG, PNG, WebP (Max 50MB)'}
                </span>
              </div>

              {!previewUrl ? (
                mediaMode === 'camera' ? (
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black min-h-[300px] max-h-[420px] flex flex-col items-center justify-center p-2 space-y-4">
                    {cameraError ? (
                      <div className="p-6 text-center space-y-3 max-w-sm">
                        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
                        <h4 className="text-sm font-bold text-white">Camera Access Error</h4>
                        <p className="text-xs text-white/60 leading-relaxed">{cameraError}</p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold inline-flex items-center gap-2"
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
                        {/* Target Reticle / Viewfinder Overlay */}
                        <div className="absolute inset-8 border border-white/30 rounded-xl pointer-events-none flex items-center justify-center">
                          <div className="w-12 h-12 border-t-2 border-b-2 border-cobalt-400/80 pointer-events-none" />
                          <div className="h-12 w-12 border-l-2 border-r-2 border-cobalt-400/80 pointer-events-none absolute" />
                        </div>
                        <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-mono text-emerald-400 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          Live Stream Active
                        </div>
                        {/* Camera Floating Action Controls */}
                        <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-3 px-4">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="px-5 py-2.5 rounded-full bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-bold shadow-xl shadow-cobalt-600/40 flex items-center gap-2 hover:scale-105 transition-all"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Capture Inspection Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="px-3 py-2 rounded-full bg-black/70 hover:bg-black text-white/80 hover:text-white text-xs font-medium border border-white/20 backdrop-blur-md"
                          >
                            Pause
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 text-center space-y-3">
                        <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 text-cobalt-400 flex items-center justify-center mx-auto">
                          <Camera className="w-7 h-7 text-cobalt-400" />
                        </div>
                        <h4 className="text-sm font-semibold text-white">Live Camera Capture</h4>
                        <p className="text-xs text-white/50 max-w-sm mx-auto">
                          Take a photo directly from your device camera for real-time MobileNetV2 assessment.
                        </p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-5 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/30 inline-flex items-center gap-2"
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
                  className={`relative rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all border-2 border-dashed bg-[#0a0f18] overflow-hidden group ${
                    isDragging
                      ? 'border-cobalt-400 bg-cobalt-950/30 shadow-[0_0_35px_rgba(36,87,214,0.3)]'
                      : 'border-white/15 hover:border-cobalt-500/50 hover:bg-[#0e1522]'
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

                  {/* Corner HUD Markers */}
                  <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-white/20 group-hover:border-cobalt-400 transition-colors pointer-events-none" />
                  <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-white/20 group-hover:border-cobalt-400 transition-colors pointer-events-none" />
                  <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-white/20 group-hover:border-cobalt-400 transition-colors pointer-events-none" />
                  <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-white/20 group-hover:border-cobalt-400 transition-colors pointer-events-none" />

                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 text-cobalt-400 flex items-center justify-center mx-auto mb-3.5 group-hover:bg-cobalt-600/20 group-hover:scale-105 transition-all">
                    {mediaMode === 'video' ? (
                      <Video className="w-7 h-7 text-cobalt-400" />
                    ) : (
                      <UploadCloud className="w-7 h-7 text-cobalt-400" />
                    )}
                  </div>

                  <h4 className="text-sm sm:text-base font-semibold text-white">
                    {mediaMode === 'video'
                      ? 'Drag and drop walkaround video here, or browse files'
                      : 'Drag and drop vehicle photograph here, or browse files'}
                  </h4>
                  <p className="text-xs text-white/50 mt-1.5 max-w-sm mx-auto leading-relaxed">
                    {mediaMode === 'video'
                      ? 'OpenCV extracts crisp keyframes using Laplacian variance filtering, rejecting motion blur and analyzing all angles.'
                      : 'Ensure the damaged panel or component is well-lit and centered for optimal MobileNetV2 feature extraction.'}
                  </p>

                  <div className="mt-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 text-white/70 text-[11px] font-mono border border-white/10">
                    <Layers className="w-3 h-3 text-cobalt-400" />
                    <span>
                      {mediaMode === 'video'
                        ? 'Automated Temporal Keyframe Sampling (4-6 Bins)'
                        : 'Real test fixtures: ml/data/real_test_samples/'}
                    </span>
                  </div>
                </div>
                )
              ) : (
                <div className="space-y-3.5">
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#05080d] flex items-center justify-center min-h-[280px] max-h-[380px]">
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

                    {/* Format badge overlay */}
                    <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-mono text-white/80">
                      {mediaMode === 'video' ? 'Walkaround Video Stream' : 'Input Tensor: 224×224 RGB'}
                    </div>

                    {!submitting && (
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-3 right-3 p-1.5 rounded-xl bg-black/70 hover:bg-black text-white backdrop-blur-md transition-colors border border-white/20"
                        title={mediaMode === 'video' ? 'Remove video' : 'Remove photograph'}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* File Metadata Strip */}
                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="font-medium text-white truncate font-mono">{file?.name}</span>
                      <span className="font-mono text-white/40 shrink-0 tabular-nums">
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
                          className="text-xs text-white/80 hover:text-white px-2.5 py-1 rounded-lg border border-white/15 hover:bg-white/5 font-medium transition-colors"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={removeImage}
                          className="text-xs text-rose-400 hover:text-rose-300 px-2.5 py-1 rounded-lg border border-rose-500/30 hover:bg-rose-950/40 font-medium transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: 3-Stage Automated Pipeline (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="surface-card rounded-2xl p-6 border border-white/10 bg-[#121924] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cobalt-400" />
                  3-Stage Automated Pipeline
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cobalt-500/10 border border-cobalt-400/30 text-cobalt-300 font-semibold">
                  Zero Manual Input
                </span>
              </div>

              <div className="space-y-3">
                {/* Stage 1 */}
                <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5 font-mono">
                      <span className="w-4 h-4 rounded-full bg-cobalt-500/20 text-cobalt-300 border border-cobalt-400/40 flex items-center justify-center text-[10px]">1</span>
                      Stage 1: Vehicle Verification & Identification
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-white/50 border border-white/10">
                      Gemini / MobileNetV2
                    </span>
                  </div>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    Verifies motor vehicle imagery, rejects non-vehicles (HTTP 422), identifies Indian Brand/Make & Model, classifies Body Segment, and extracts legible plates.
                  </p>
                </div>

                {/* Stage 2 */}
                <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5 font-mono">
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center justify-center text-[10px]">2</span>
                      Stage 2: Damage Severity Classification
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                      Local CNN (100% Offline)
                    </span>
                  </div>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    Evaluates damage across 4 canonical classes (<span className="text-white/80">undamaged, minor, moderate, severe</span>) using local fine-tuned MobileNetV2 with hierarchical damage mass verification.
                  </p>
                </div>

                {/* Stage 3 */}
                <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5 font-mono">
                      <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 flex items-center justify-center text-[10px]">3</span>
                      Stage 3: Comparative Repair Cost Estimation
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Trained Indian Car ML
                    </span>
                  </div>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    Matches 104+ Indian catalog vehicles to predict Authorized Dealership vs. Verified Multibrand Workshop INR repair outlays (<span className="text-white/80">R² = 0.999</span>). Undamaged vehicles strictly evaluate to ₹0 parts/labor.
                  </p>
                </div>
              </div>
            </div>

            {/* Inspection Pre-Flight Checklist */}
            <div className="surface-card rounded-2xl p-5 border border-white/10 bg-[#121924] text-xs text-white/70 space-y-2.5">
              <span className="text-[11px] font-bold text-white uppercase tracking-wider block flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-cobalt-400" />
                Deep Learning Model Pre-Flight
              </span>
              <ul className="space-y-2 text-[11px] text-white/50">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cobalt-400 shrink-0" />
                  <span>Input image normalized to 224×224 RGB bilinear array</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cobalt-400 shrink-0" />
                  <span>Multi-layer transfer learning weights with Softmax probabilities</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cobalt-400 shrink-0" />
                  <span>Output logged to SQLite database with ReportLab PDF registry</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Loading Progress State */}
        {submitting && (
          <div className="relative p-6 rounded-2xl bg-cobalt-950/40 border border-cobalt-800/80 space-y-3.5 overflow-hidden animate-in fade-in duration-150">
            {/* Animated Laser Scanning Line */}
            <div className="landing-scan-line" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-cobalt-400 animate-spin" />
                <div>
                  <h4 className="text-xs font-bold text-white">
                    Executing MobileNetV2 Deep Learning Pipeline...
                  </h4>
                  <p className="text-[11px] text-white/60">
                    Streaming multipart payload to FastAPI backend and evaluating 4-class damage severity.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-cobalt-300 bg-cobalt-900/60 border border-cobalt-700/60 px-2.5 py-0.5 rounded-full font-semibold">
                PIPELINE IN-FLIGHT
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[10px] text-white/50 font-mono pt-1 border-t border-cobalt-800/40">
              <span>1. Multipart Payload Ingestion</span>
              <span className="text-center">2. 224×224 RGB Preprocessing</span>
              <span className="text-right">3. 4-Tier Softmax Verdict</span>
            </div>
          </div>
        )}

        {/* Error Notification Banner */}
        {errorState && !submitting && errorState.category === 'non_vehicle' && (
          <div className="p-6 rounded-2xl bg-[#111722] border border-amber-500/40 shadow-xl space-y-4 animate-in fade-in duration-150 text-white">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    STAGE-1 GATE REJECTION (HTTP 422)
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-xs text-amber-300/80 font-mono">Pre-Classification Gate</span>
                  <h4 className="text-sm font-bold text-white w-full sm:w-auto">{errorState.title}</h4>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">{errorState.message}</p>
              </div>
            </div>

            {/* Diagnostic Telemetry Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                <span className="text-white/40 block text-[10px] uppercase font-mono font-semibold">
                  Detected Subject (Top 1)
                </span>
                <span className="font-semibold text-amber-300 font-mono text-xs capitalize">
                  {errorState.nonVehicleData?.detected_subject || 'Unknown object'}
                </span>
                <span className="text-[10px] text-white/40 block font-mono">
                  Confidence: {((errorState.nonVehicleData?.detected_confidence ?? 0) * 100).toFixed(1)}%
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                <span className="text-white/40 block text-[10px] uppercase font-mono font-semibold">
                  Cumulative Vehicle Score
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-semibold text-rose-400 font-mono text-xs">
                    {((errorState.nonVehicleData?.vehicle_probability ?? 0) * 100).toFixed(2)}%
                  </span>
                  <span className="text-[10px] text-white/40 font-mono">/ 10.00% required</span>
                </div>
                <span className="text-[10px] text-rose-400/80 block font-mono">Below Gate Threshold</span>
              </div>

              <div className="p-3 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                <span className="text-white/40 block text-[10px] uppercase font-mono font-semibold">
                  Gate Latency
                </span>
                <span className="font-semibold text-white font-mono text-xs">
                  {errorState.nonVehicleData?.gate_time_ms ?? 0} ms
                </span>
                <span className="text-[10px] text-white/40 block font-mono">MobileNetV2 ImageNet-1K</span>
              </div>
            </div>

            {/* Top Predictions Breakdown */}
            {errorState.nonVehicleData?.top_predictions && errorState.nonVehicleData.top_predictions.length > 0 && (
              <div className="p-3 rounded-xl bg-[#0a0f18] border border-white/10 space-y-2 text-xs">
                <span className="text-[10px] text-white/40 font-mono uppercase font-semibold block">
                  Top ImageNet Classifications
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {errorState.nonVehicleData.top_predictions.map((pred, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/5 font-mono text-[11px]"
                    >
                      <span className="text-white/80 truncate capitalize">
                        {idx + 1}. {pred.label}
                      </span>
                      <span className="text-white/50 shrink-0 tabular-nums ml-2">
                        {(pred.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Audit Pipeline Invariant Confirmation Banner */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3 text-xs text-amber-200/90">
              <Shield className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="leading-relaxed">
                <span className="font-bold text-amber-300">Pipeline Invariant Enforced: </span>
                No damage score or repair estimate was generated. SQLite audit records and upload storage were not modified.
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  removeImage();
                  fileInputRef.current?.click();
                }}
                className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-subtle flex items-center gap-2 transition-colors"
              >
                <Car className="w-4 h-4" />
                <span>Choose a Vehicle Photo</span>
              </button>
            </div>
          </div>
        )}

        {/* Standard Error Notification Banner (For Non-Gate Errors) */}
        {errorState && !submitting && errorState.category !== 'non_vehicle' && (
          <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-800/60 shadow-lg space-y-3 animate-in fade-in duration-150 text-white">
            <div className="flex items-start gap-3">
              {renderErrorIcon()}
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded bg-rose-900/60 text-rose-300 border border-rose-700/60">
                    {errorState.category.replace('_', ' ')}
                  </span>
                  <h4 className="text-xs font-bold text-white">{errorState.title}</h4>
                </div>
                <p className="text-xs text-white/70 leading-relaxed">{errorState.message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              {file && (
                <button
                  type="button"
                  onClick={executeAssessment}
                  className="px-3.5 py-1.5 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-subtle flex items-center gap-1.5 transition-colors"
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
                className="px-3.5 py-1.5 rounded-xl border border-white/15 hover:bg-white/5 text-xs font-medium text-white/80 hover:text-white transition-colors"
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
            className="px-4 py-2.5 rounded-xl border border-white/15 hover:border-white/30 hover:bg-white/5 text-xs font-medium text-white/80 hover:text-white transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!file || submitting}
            className="px-6 py-3 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 disabled:bg-white/10 disabled:text-white/30 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/30 transition-all flex items-center gap-2 active:scale-[0.98]"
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
