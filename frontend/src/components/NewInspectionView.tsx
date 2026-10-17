import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  FileImage,
  X,
  Car,
  AlertCircle,
  Loader2,
  Sparkles,
  RefreshCw,
  WifiOff,
  AlertTriangle,
  FileWarning,
  CheckCircle2,
  Info,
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
        message: `File "${selectedFile.name}" is completely empty (0 bytes). Please upload a valid vehicle photograph.`,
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
        message: `File "${selectedFile.name}" is not supported. Please upload a JPEG, PNG, or WebP photograph.`,
      });
      return false;
    }

    // 3. Client-side size limit validation (max 50 MB)
    const maxBytes = 50 * 1024 * 1024;
    if (selectedFile.size > maxBytes) {
      setErrorState({
        category: 'invalid_file',
        title: 'File Size Limit Exceeded',
        message: `File size (${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB) exceeds maximum allowed limit (50 MB).`,
      });
      return false;
    }

    // Valid file: clear previous error and set file + preview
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
    // Prevent duplicate submissions while in-flight
    if (submitting) return;

    if (!file) {
      setErrorState({
        category: 'invalid_file',
        title: 'Missing Vehicle Photograph',
        message: 'Please select or upload a vehicle damage photograph to proceed with inspection.',
      });
      return;
    }

    try {
      setSubmitting(true);
      setErrorState(null);

      // Genuine multipart request to POST /api/v1/assessments/upload-image
      const result = await uploadAssessmentImage(
        file,
        vehicleCategory,
        vehicleId.trim() || 'VEH-UNKNOWN',
        vehicleMakeModel.trim() || 'Vehicle (Standard)'
      );

      // Verify that result contains predicted class before proceeding
      if (!result || !result.predicted_class) {
        throw new Error('Incomplete inference response received from backend.');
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
            'The uploaded image was rejected by the backend. Ensure it is not corrupted and satisfies minimum dimensions (32×32).',
        });
      } else if (status === 503) {
        setErrorState({
          category: 'http_503',
          statusCode: 503,
          title: 'Model Service Unavailable (HTTP 503)',
          message:
            detail ||
            'The genuine MobileNetV2 damage detection model is currently unavailable on the backend.',
        });
      } else if (err?.code === 'ERR_NETWORK' || !err?.response) {
        setErrorState({
          category: 'connection_error',
          title: 'Backend Connection Error',
          message: `Unable to connect to the FastAPI inference server at ${API_BASE_URL}. Ensure the backend service is running on http://127.0.0.1:8000.`,
        });
      } else {
        setErrorState({
          category: 'generic',
          statusCode: status,
          title: `Inspection Error ${status ? `(HTTP ${status})` : ''}`,
          message: detail || err?.message || 'An unexpected error occurred while executing damage assessment.',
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
        return <WifiOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />;
      case 'http_503':
        return <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />;
      case 'invalid_file':
        return <FileWarning className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />;
      default:
        return <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />;
    }
  };

  const getErrorBadgeClass = () => {
    switch (errorState?.category) {
      case 'connection_error':
      case 'http_503':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      default:
        return 'bg-rose-100 text-rose-800 border-rose-300';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="surface-card rounded-2xl p-6 border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <span className="badge-pill bg-electric-50 text-electric-700 border border-electric-200 mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-electric-600" />
              Inspection Wizard
            </span>
            <h2 className="text-xl font-bold text-navy-950">Initiate Vehicle Damage Inspection</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload genuine vehicle damage imagery for deep learning severity diagnosis (MobileNetV2, 224×224 RGB).
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="text-xs text-slate-500 hover:text-navy-950 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Vehicle Metadata */}
        <div className="surface-card rounded-2xl p-6 border-slate-200 space-y-4">
          <h3 className="text-sm font-bold text-navy-950 uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Car className="w-4 h-4 text-electric-600" />
            1. Vehicle Identity & Category
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="vehicle-registration" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registration / Identifier
              </label>
              <input
                id="vehicle-registration"
                type="text"
                required
                disabled={submitting}
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                placeholder="e.g. MH-12-AB-1234"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none font-mono disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>

            <div>
              <label htmlFor="vehicle-make-model" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Vehicle Make & Model
              </label>
              <input
                id="vehicle-make-model"
                type="text"
                required
                disabled={submitting}
                value={vehicleMakeModel}
                onChange={(e) => setVehicleMakeModel(e.target.value)}
                placeholder="e.g. Honda City ZX (2022)"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>

            <div>
              <label htmlFor="vehicle-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Body Segment / Multiplier
              </label>
              <select
                id="vehicle-category"
                disabled={submitting}
                value={vehicleCategory}
                onChange={(e) => setVehicleCategory(e.target.value as VehicleCategory)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none bg-white capitalize disabled:bg-slate-50 disabled:text-slate-400"
              >
                {Object.entries(VEHICLE_MULTIPLIERS).map(([catKey, info]) => (
                  <option key={catKey} value={catKey}>
                    {catKey.toUpperCase()} ({info.multiplier}x benchmark)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Step 2: Image Upload & Preview */}
        <div className="surface-card rounded-2xl p-6 border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-950 uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <FileImage className="w-4 h-4 text-electric-600" />
              2. Vehicle Damage Photograph
            </h3>
            <span className="text-xs text-slate-400">Accepted: JPEG, PNG, WebP (Max 50MB)</span>
          </div>

          {!previewUrl ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => !submitting && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-electric-500 bg-electric-50/50'
                  : 'border-slate-300 hover:border-electric-400 hover:bg-slate-50/60'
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
              <div className="w-14 h-14 rounded-2xl bg-electric-50 text-electric-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                <UploadCloud className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-navy-950">Drag & drop photo here, or browse files</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Capture the damaged area with good lighting and clear panel angles for optimal MobileNetV2 assessment.
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px]">
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>Test samples available in ml/data/real_test_samples/</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center min-h-[260px] max-h-[380px]">
                <img
                  src={previewUrl}
                  alt="Vehicle damage preview"
                  className="max-h-[380px] w-auto object-contain"
                />
                {!submitting && (
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-navy-950/70 hover:bg-navy-950 text-white backdrop-blur-sm transition-colors"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-navy-950/70 text-white text-[11px] backdrop-blur-sm flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {file?.name} ({(file!.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  Ready for transmission to <span className="font-mono text-slate-700 font-semibold">/api/v1/assessments/upload-image</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={submitting}
                    className="text-xs text-slate-600 hover:text-navy-950 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-medium disabled:opacity-50"
                  >
                    Replace Photograph
                  </button>
                  <button
                    type="button"
                    onClick={removeImage}
                    disabled={submitting}
                    className="text-xs text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 font-medium disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Loading in-flight State Banner */}
        {submitting && (
          <div className="p-5 rounded-2xl bg-electric-50/70 border border-electric-200 space-y-3 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-electric-600 animate-spin" />
                <div>
                  <h4 className="text-xs font-bold text-navy-950">
                    Running Deep Learning Inference Pipeline...
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Sending multipart payload to FastAPI backend and evaluating with MobileNetV2.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-electric-700 bg-electric-100 px-2 py-0.5 rounded-full font-semibold">
                In-flight
              </span>
            </div>

            <div className="w-full bg-electric-100 rounded-full h-1.5 overflow-hidden">
              <div className="bg-electric-600 h-1.5 rounded-full animate-pulse w-full" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500 font-mono pt-1">
              <span className="truncate">1. Multipart Stream</span>
              <span className="truncate text-center">2. 224×224 Bilinear Resize</span>
              <span className="truncate text-right">3. 4-Class Softmax Output</span>
            </div>
          </div>
        )}

        {/* Error Notification Banner with Retry & Clear actions */}
        {errorState && !submitting && (
          <div className="p-5 rounded-2xl bg-white border border-rose-200 shadow-xs space-y-3 animate-in fade-in duration-150">
            <div className="flex items-start gap-3">
              {renderErrorIcon()}
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getErrorBadgeClass()}`}>
                    {errorState.category.replace('_', ' ')}
                  </span>
                  <h4 className="text-xs font-bold text-navy-950">{errorState.title}</h4>
                </div>
                <p className="text-xs text-slate-600">{errorState.message}</p>
              </div>
            </div>

            {/* Action buttons for retry or choosing another photo */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {file && (
                <button
                  type="button"
                  onClick={executeAssessment}
                  className="px-3.5 py-1.5 rounded-xl bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Assessment</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  removeImage();
                  fileInputRef.current?.click();
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
              >
                Choose Another Photo
              </button>
            </div>
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!file || submitting}
            className="px-6 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running MobileNetV2 Inference...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Execute Deep Learning Assessment</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
