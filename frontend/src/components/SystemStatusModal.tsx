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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div
        className="bg-[#0d1219] rounded-2xl max-w-2xl w-full shadow-2xl border border-white/15 overflow-hidden text-white relative animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#121924]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cobalt-500/10 border border-cobalt-500/20 text-cobalt-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                System Telemetry & Model Specifications
              </h3>
              <p className="text-xs text-white/50">FastAPI backend inspection and runtime parameters</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-7 h-7 rounded-full border-2 border-cobalt-500 border-t-transparent animate-spin mx-auto" />
              <p className="text-xs text-white/50 font-mono">Querying /api/v1/health endpoint...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300 space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Backend Connection Failed</span>
              </div>
              <p className="text-rose-200/80">{error}</p>
              <p className="text-[11px] text-white/40 pt-1 font-mono">
                Start backend: uvicorn app.main:app --reload
              </p>
            </div>
          ) : (
            <div className="space-y-6 text-xs">
              {/* Section 1: Deep Learning Engine */}
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-white/50 mb-3 flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-cobalt-400" />
                  Computer Vision & Deep Learning Engine
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                    <span className="text-white/40 block text-[10px] uppercase font-semibold">
                      Model Architecture
                    </span>
                    <span className="font-semibold text-white font-mono">
                      {health?.model.target_architecture || 'MobileNetV2 (224x224)'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                    <span className="text-white/40 block text-[10px] uppercase font-semibold">
                      Artifact Status
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] shrink-0" />
                      <span className="font-semibold text-emerald-300 font-mono">
                        {health?.model.weights_present ? 'Loaded & Active (.keras)' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                    <span className="text-white/40 block text-[10px] uppercase font-semibold">
                      Internal Rescaling Layer
                    </span>
                    <span className="font-semibold text-white font-mono">
                      {health?.model.has_internal_rescaling ? 'Active ([0, 255] → [-1, 1])' : 'Standard Normalized'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
                    <span className="text-white/40 block text-[10px] uppercase font-semibold">
                      Output Softmax Classes
                    </span>
                    <span className="font-semibold text-white font-mono">
                      {health?.model.supported_classes?.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="mt-3 p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 font-mono text-[11px] text-white/70 break-all space-y-1">
                  <span className="text-white/40 block text-[10px] uppercase font-sans font-semibold">
                    Resolved Weights Artifact
                  </span>
                  <div>{health?.model.weights_path}</div>
                </div>
              </div>

              {/* Section 2: Storage Subsystems */}
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-white/50 mb-3 flex items-center gap-2">
                  <HardDrive className="w-3.5 h-3.5 text-cobalt-400" />
                  Storage Subsystems & File Permissions
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-white/40 block text-[10px] uppercase">Uploads Dir</span>
                      <span className="font-semibold text-white font-mono text-[11px]">storage/uploads</span>
                    </div>
                    {health?.storage.uploads_dir_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-white/30" />
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-white/40 block text-[10px] uppercase">Frames Dir</span>
                      <span className="font-semibold text-white font-mono text-[11px]">temp_frames</span>
                    </div>
                    {health?.storage.frames_dir_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-white/30" />
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-white/40 block text-[10px] uppercase">Reports Dir</span>
                      <span className="font-semibold text-white font-mono text-[11px]">reports</span>
                    </div>
                    {health?.storage.reports_dir_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-white/30" />
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Environment Metadata */}
              <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-2 text-xs text-white/70">
                <div className="flex justify-between">
                  <span className="text-white/50">Service:</span>
                  <span className="font-semibold text-white">{health?.service}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">Environment:</span>
                  <span className="capitalize font-medium text-white">{health?.environment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">API Gateway Version:</span>
                  <span className="font-mono text-white">v{health?.api_version}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-[#121924] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold transition-all"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
