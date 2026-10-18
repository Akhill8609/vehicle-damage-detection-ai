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
  SlidersHorizontal,
  ArrowRight,
  Shield,
  Layers,
} from 'lucide-react';
import { AssessmentResponse, VehicleCategory } from '../types';
import { uploadAssessmentImage, VEHICLE_MULTIPLIERS, API_BASE_URL } from '../api';

interface NewInspectionViewProps {
  onAssessmentComplete: (
    result: AssessmentResponse,
    vehicleInfo: { id: string; makeModel: string; category: VehicleCategory; previewUrl?: string }
  ) => void;
  onCancel: () => void;
}

export interface InspectionErrorState {
  category: 'invalid_file' | 'http_400' | 'http_503' | 'connection_error' | 'generic';
  title: string;
  message: string;
  statusCode?: number;
}

export const NewInspectionView: React.FC<NewInspectionViewProps> = ({
  onAssessmentComplete,
  onCancel,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [vehicleId, setVehicleId] = useState<string>('MH-12-AB-3042');
  const [vehicleMakeModel, setVehicleMakeModel] = useState<string>('Honda City ZX (2022)');
  const [vehicleCategory, setVehicleCategory] = useState<VehicleCategory>('sedan');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<InspectionErrorState | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up object URLs on unmount or file replacement
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const validateAndSetFile = (selectedFile: File) => {
    // 1. Client-side empty file validation
    if (selectedFile.size === 0) {
      setErrorState({
        category: 'invalid_file',
        title: 'Empty File (0 Bytes)',
        message: `File "${selectedFile.name}" is empty (0 bytes). Please select a valid vehicle photograph.`,
      });
      return false;
    }

    // 2. Client-side format validation (MIME + Extension check)
    const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    const validExts = ['jpg', 'jpeg', 'png', 'webp'];
    const isValidFormat = validMimes.includes(selectedFile.type) || validExts.includes(ext || '');

    if (!isValidFormat) {
      setErrorState({
        category: 'invalid_file',
        title: 'Unsupported Image Format',
        message: `File "${selectedFile.name}" is unsupported. Accepted formats: JPEG, PNG, or WebP.`,
      });
      return false;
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
        title: 'Vehicle Photograph Required',
        message: 'Please attach a vehicle damage photograph before initiating inspection.',
      });
      return;
    }

    try {
      setSubmitting(true);
      setErrorState(null);

      const result = await uploadAssessmentImage(
        file,
        vehicleCategory,
        vehicleId.trim() || 'VEH-UNKNOWN',
        vehicleMakeModel.trim() || 'Vehicle (Standard)'
      );

      if (!result || !result.predicted_class) {
        throw new Error('Inference response missing predicted severity class.');
      }

      onAssessmentComplete(result, {
        id: vehicleId.trim() || 'VEH-UNKNOWN',
        makeModel: vehicleMakeModel.trim() || 'Vehicle (Standard)',
        category: vehicleCategory,
        previewUrl: previewUrl || undefined,
      });
    } catch (err: any) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;

      if (status === 400) {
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Primary Column: Image Upload & Preview (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="surface-card rounded-2xl p-6 border border-white/10 bg-[#121924] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
                  <FileImage className="w-4 h-4 text-cobalt-400" />
                  Vehicle Photograph Ingestion
                </span>
                <span className="text-[11px] font-mono text-white/40">JPEG, PNG, WebP (Max 50MB)</span>
              </div>

              {!previewUrl ? (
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
                    accept="image/jpeg,image/png,image/webp"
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
                    <UploadCloud className="w-7 h-7 text-cobalt-400" />
                  </div>

                  <h4 className="text-sm sm:text-base font-semibold text-white">
                    Drag and drop vehicle photograph here, or browse files
                  </h4>
                  <p className="text-xs text-white/50 mt-1.5 max-w-sm mx-auto leading-relaxed">
                    Ensure the damaged panel or component is well-lit and centered for optimal MobileNetV2 feature extraction.
                  </p>

                  <div className="mt-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 text-white/70 text-[11px] font-mono border border-white/10">
                    <Layers className="w-3 h-3 text-cobalt-400" />
                    <span>Real test fixtures: ml/data/real_test_samples/</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#05080d] flex items-center justify-center min-h-[280px] max-h-[380px]">
                    <img
                      src={previewUrl}
                      alt="Vehicle preview"
                      className="max-h-[380px] w-full object-contain"
                    />

                    {/* Format badge overlay */}
                    <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-mono text-white/80">
                      Input Tensor: 224×224 RGB
                    </div>

                    {!submitting && (
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-3 right-3 p-1.5 rounded-xl bg-black/70 hover:bg-black text-white backdrop-blur-md transition-colors border border-white/20"
                        title="Remove photograph"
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
                        ({(file!.size / 1024).toFixed(1)} KB)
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

          {/* Right Column: Vehicle Metadata & Specifications (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="surface-card rounded-2xl p-6 border border-white/10 bg-[#121924] space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2 pb-3 border-b border-white/10">
                <SlidersHorizontal className="w-4 h-4 text-cobalt-400" />
                Vehicle Identity & Body Segment
              </span>

              <div className="space-y-4">
                <div>
                  <label htmlFor="vehicle-registration" className="block text-xs font-semibold text-white/80 mb-1.5">
                    Registration / Identification Tag
                  </label>
                  <input
                    id="vehicle-registration"
                    type="text"
                    required
                    disabled={submitting}
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    placeholder="e.g. MH-12-AB-3042"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#0a0f18] border border-white/15 focus:border-cobalt-500 focus:ring-1 focus:ring-cobalt-500 text-white placeholder:text-white/30 outline-none font-mono tabular-nums disabled:opacity-50"
                  />
                  <span className="text-[11px] text-white/40 mt-1 block font-mono">
                    Used for audit records and ReportLab PDF compilation
                  </span>
                </div>

                <div>
                  <label htmlFor="vehicle-make-model" className="block text-xs font-semibold text-white/80 mb-1.5">
                    Vehicle Make & Model Description
                  </label>
                  <input
                    id="vehicle-make-model"
                    type="text"
                    required
                    disabled={submitting}
                    value={vehicleMakeModel}
                    onChange={(e) => setVehicleMakeModel(e.target.value)}
                    placeholder="e.g. Honda City ZX (2022)"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#0a0f18] border border-white/15 focus:border-cobalt-500 focus:ring-1 focus:ring-cobalt-500 text-white placeholder:text-white/30 outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label htmlFor="vehicle-category" className="block text-xs font-semibold text-white/80 mb-1.5">
                    Vehicle Segment Multiplier
                  </label>
                  <select
                    id="vehicle-category"
                    disabled={submitting}
                    value={vehicleCategory}
                    onChange={(e) => setVehicleCategory(e.target.value as VehicleCategory)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#0a0f18] border border-white/15 focus:border-cobalt-500 focus:ring-1 focus:ring-cobalt-500 text-white font-mono outline-none capitalize disabled:opacity-50 cursor-pointer"
                  >
                    {Object.entries(VEHICLE_MULTIPLIERS).map(([catKey, info]) => (
                      <option key={catKey} value={catKey} className="bg-[#0a0f18] text-white">
                        {catKey.toUpperCase()} ({info.multiplier.toFixed(2)}× base repair matrix)
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-white/40 mt-1 block font-mono">
                    Calibrates parts and labor rates against vehicle segment
                  </span>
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
        {errorState && !submitting && (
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
                <span>Evaluating Image...</span>
              </>
            ) : (
              <>
                <span>Execute Deep Learning Assessment</span>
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
