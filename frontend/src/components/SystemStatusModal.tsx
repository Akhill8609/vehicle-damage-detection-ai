import React from 'react';
import { BackendHealth } from '../types';
import { X, Cpu, HardDrive, CheckCircle2, AlertCircle, Layers } from 'lucide-react';

interface SystemStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  health: BackendHealth | null;
  loading: boolean;
  error: string | null;
}

export const SystemStatusModal: React.FC<SystemStatusModalProps> = ({
  isOpen,
  onClose,
  health,
  loading,
  error,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="surface-card rounded-2xl max-w-2xl w-full shadow-elevated border border-slate-200 overflow-hidden bg-white"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-electric-100 text-electric-700">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-950">System Architecture & Model Specs</h3>
              <p className="text-xs text-slate-500">FastAPI backend inspection and runtime parameters</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-navy-950 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {loading ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-8 h-8 rounded-full border-2 border-electric-600 border-t-transparent animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Querying /api/v1/health endpoint...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Backend Connection Failed</span>
              </div>
              <p className="text-rose-700">{error}</p>
              <p className="text-[11px] text-slate-500 pt-2">
                Make sure the FastAPI server is running: <code className="bg-rose-100 px-1.5 py-0.5 rounded">uvicorn app.main:app --reload</code>
              </p>
            </div>
          ) : (
            <div className="space-y-6 text-xs">
              {/* Section 1: Deep Learning Engine */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-electric-600" />
                  Computer Vision & Deep Learning Engine
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Model Architecture</span>
                    <span className="font-semibold text-navy-950 font-mono">
                      {health?.model.target_architecture || 'MobileNetV2 (224x224)'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Model Weights Artifact</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="font-semibold text-emerald-700">
                        {health?.model.weights_present ? 'Loaded & Ready (.keras)' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Internal Rescaling Layer</span>
                    <span className="font-semibold text-navy-950">
                      {health?.model.has_internal_rescaling ? 'Active (0–255 → [-1, 1])' : 'Standard Normalized'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Output Softmax Classes</span>
                    <span className="font-semibold text-navy-950 font-mono">
                      {health?.model.supported_classes?.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-100 font-mono text-[11px] text-slate-600 break-all">
                  <span className="text-slate-400 block text-[10px] uppercase font-sans font-semibold">Resolved Artifact Path</span>
                  {health?.model.weights_path}
                </div>
              </div>

              {/* Section 2: Storage & Media Processing */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-electric-600" />
                  Storage Subsystems & File Permissions
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Uploads Dir</span>
                      <span className="font-semibold text-navy-950">storage/uploads</span>
                    </div>
                    {health?.storage.uploads_dir_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-500" />
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Frames Dir</span>
                      <span className="font-semibold text-navy-950">temp_frames</span>
                    </div>
                    {health?.storage.frames_dir_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-500" />
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Reports Dir</span>
                      <span className="font-semibold text-navy-950">reports</span>
                    </div>
                    {health?.storage.reports_dir_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Project Metadata */}
              <div className="p-4 rounded-xl bg-electric-50/60 border border-electric-100 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-semibold text-navy-950">{health?.service}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Environment:</span>
                  <span className="capitalize font-medium text-navy-950">{health?.environment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">API Gateway Version:</span>
                  <span className="font-mono text-navy-950">v{health?.api_version}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
