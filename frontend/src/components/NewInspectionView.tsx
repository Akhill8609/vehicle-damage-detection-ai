import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileImage,
  X,
  Car,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { AssessmentResponse, VehicleCategory } from '../types';
import { uploadAssessmentImage, VEHICLE_MULTIPLIERS } from '../api';

interface NewInspectionViewProps {
  onAssessmentComplete: (result: AssessmentResponse, vehicleInfo: { id: string; makeModel: string; category: VehicleCategory; previewUrl?: string }) => void;
  onCancel: () => void;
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (selectedFile: File) => {
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(selectedFile.type)) {
      setErrorMessage('Unsupported format. Please upload a JPEG, PNG, or WebP photograph.');
      return;
    }

    // Validate size (max 50 MB)
    if (selectedFile.size > 50 * 1024 * 1024) {
      setErrorMessage('Image file exceeds the 50 MB size limit.');
      return;
    }

    setErrorMessage(null);
    setFile(selectedFile);

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const removeImage = () => {
    setFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage('Please select or upload a vehicle photograph to evaluate.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      const result = await uploadAssessmentImage(file, vehicleCategory);

      onAssessmentComplete(result, {
        id: vehicleId.trim() || 'VEH-UNKNOWN',
        makeModel: vehicleMakeModel.trim() || 'Vehicle (Standard)',
        category: vehicleCategory,
        previewUrl: previewUrl || undefined,
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        'Inference failed. Check that the FastAPI backend server is running.';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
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
              Upload high-resolution vehicle damage imagery for deep learning severity diagnosis ($224 \times 224$).
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-slate-500 hover:text-navy-950 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-100"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registration / Identifier
              </label>
              <input
                type="text"
                required
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                placeholder="e.g. MH-12-AB-1234"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Vehicle Make & Model
              </label>
              <input
                type="text"
                required
                value={vehicleMakeModel}
                onChange={(e) => setVehicleMakeModel(e.target.value)}
                placeholder="e.g. Honda City ZX (2022)"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Body Segment / Multiplier
              </label>
              <select
                value={vehicleCategory}
                onChange={(e) => setVehicleCategory(e.target.value as VehicleCategory)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none bg-white capitalize"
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
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-electric-500 bg-electric-50/50'
                  : 'border-slate-300 hover:border-electric-400 hover:bg-slate-50/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => e.target.files && e.target.files[0] && handleFileChange(e.target.files[0])}
                className="hidden"
              />
              <div className="w-14 h-14 rounded-2xl bg-electric-50 text-electric-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                <UploadCloud className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-navy-950">Drag & drop photo here, or browse files</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Capture the damaged area with good lighting and clear panel angles for optimal MobileNetV2 assessment.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center max-h-96">
                <img
                  src={previewUrl}
                  alt="Vehicle damage preview"
                  className="max-h-96 w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-navy-950/70 hover:bg-navy-950 text-white backdrop-blur-sm transition-colors"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-navy-950/70 text-white text-[11px] backdrop-blur-sm">
                  {file?.name} ({(file!.size / 1024).toFixed(1)} KB)
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-slate-600 hover:text-navy-950 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-medium"
                >
                  Replace Photograph
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error notification banner */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Inspection Error</p>
              <p className="text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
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
