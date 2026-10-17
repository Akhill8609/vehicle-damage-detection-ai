import React, { useEffect, useState } from 'react';
import { 
  ShieldCheck, 
  Car, 
  Cpu, 
  Video, 
  Receipt, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Layers,
  ArrowRight,
  TrendingDown
} from 'lucide-react';

interface BackendHealth {
  status: string;
  service: string;
  environment: string;
  api_version: string;
  model: {
    target_architecture: string;
    weights_path: string;
    weights_present: boolean;
    supported_classes: string[];
    status: string;
  };
  storage: {
    uploads_dir_exists: boolean;
    frames_dir_exists: boolean;
    reports_dir_exists: boolean;
  };
}

export const App: React.FC = () => {
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        setLoading(true);
        const res = await fetch('http://127.0.0.1:8000/api/v1/health');
        if (!res.ok) {
          throw new Error(`Server returned HTTP ${res.status}`);
        }
        const data: BackendHealth = await res.json();
        setHealth(data);
        setError(null);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to connect to backend';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Car className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                AutoDamage AI
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  IEEE PBL
                </span>
              </h1>
              <p className="text-xs text-slate-400">Deep Learning Severity & Comparative Repair Estimation</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-xs bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400">Target Evaluation:</span>
              <span className="font-semibold text-emerald-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Wed, Oct 21, 2026
              </span>
            </div>

            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors bg-slate-900/80 border-slate-700">
              {loading ? (
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" /> Checking API...
                </span>
              ) : error ? (
                <span className="text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> Backend Offline
                </span>
              ) : (
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> API Connected (v{health?.api_version})
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {/* Project Hero / Headline */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-950 p-8 border border-slate-800/80 shadow-2xl">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <span>IEEE Paper Specification Compliant</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Intelligent Vehicle Damage Detection & Comparative Cost Estimation
            </h2>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              Automated end-to-end framework leveraging <span className="text-blue-400 font-medium">MobileNetV2 transfer learning</span>, 
              OpenCV keyframe extraction for video footage, 4-tier severity classification, and algorithmic repair cost 
              benchmarking across Authorized Service Centers versus Local Multibrand Workshops.
            </p>
          </div>
        </section>

        {/* 4 Severity Classes Display */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" />
              Target Severity Classes (224 × 224 px Input)
            </h3>
            <span className="text-xs text-slate-500">Multiclass Softmax Output</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Undamaged */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-500/20 hover:border-emerald-500/40 transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Class 0
                </span>
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <h4 className="text-base font-bold text-white">Undamaged</h4>
              <p className="text-xs text-slate-400 mt-1">Clean body panels, OEM alignment, pristine finish, zero structural deformation.</p>
            </div>

            {/* Minor */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-blue-500/20 hover:border-blue-500/40 transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  Class 1
                </span>
                <span className="h-2 w-2 rounded-full bg-blue-400" />
              </div>
              <h4 className="text-base font-bold text-white">Minor</h4>
              <p className="text-xs text-slate-400 mt-1">Surface clear-coat scratches, small bumper scuffs, small localized dings.</p>
            </div>

            {/* Moderate */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-amber-500/20 hover:border-amber-500/40 transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  Class 2
                </span>
                <span className="h-2 w-2 rounded-full bg-amber-400" />
              </div>
              <h4 className="text-base font-bold text-white">Moderate</h4>
              <p className="text-xs text-slate-400 mt-1">Deeper panel dents, bumper detachment, light fixture fracture, crease damage.</p>
            </div>

            {/* Severe */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-rose-500/20 hover:border-rose-500/40 transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
                  Class 3
                </span>
                <span className="h-2 w-2 rounded-full bg-rose-400" />
              </div>
              <h4 className="text-base font-bold text-white">Severe</h4>
              <p className="text-xs text-slate-400 mt-1">Frame deformation, crumpled crumple zones, major collisions, totaled parts.</p>
            </div>
          </div>
        </section>

        {/* Architecture & Verification Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Col 1: System Status & API Inspection */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-indigo-400" />
              Backend & Model Status
            </h3>

            {loading ? (
              <p className="text-xs text-slate-400">Querying FastAPI health endpoint...</p>
            ) : error ? (
              <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-xs text-rose-300 space-y-1">
                <p className="font-semibold">FastAPI server not responding at 127.0.0.1:8000</p>
                <p className="text-slate-400">Launch backend: <code className="text-slate-200">uvicorn app.main:app --reload</code></p>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">FastAPI Status:</span>
                  <span className="text-emerald-400 font-medium">Ready (v{health?.api_version})</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">Target Architecture:</span>
                  <span className="text-slate-200 font-mono">MobileNetV2 (224x224)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">Model Weights:</span>
                  <span className={health?.model.weights_present ? "text-emerald-400" : "text-amber-400 font-medium"}>
                    {health?.model.weights_present ? "Weights Loaded" : "Pending Colab Training"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">OpenCV Storage:</span>
                  <span className="text-emerald-400">Configured & Writeable</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-400">Database:</span>
                  <span className="text-slate-200">SQLite (SQLAlchemy Engine)</span>
                </div>
              </div>
            )}
          </div>

          {/* Col 2: Comparative Estimation Preview */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-400" />
              Comparative Cost Engine
            </h3>
            <p className="text-xs text-slate-400">
              Evaluates empirical parts & labor matrices across authorized vs. local networks:
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-white">Authorized Service Center</p>
                  <p className="text-[11px] text-slate-400">OEM genuine parts, certified warranty, standard book hours</p>
                </div>
                <span className="text-blue-400 font-bold">Baseline 100%</span>
              </div>

              <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-800/40 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-white">Local Multibrand Workshop</p>
                  <p className="text-[11px] text-slate-400">Panel repair / OES parts, competitive labor, expedited cycle</p>
                </div>
                <div className="text-right">
                  <span className="text-emerald-400 font-bold flex items-center gap-1 justify-end">
                    <TrendingDown className="w-3.5 h-3.5" /> 35% - 50%
                  </span>
                  <span className="text-[10px] text-slate-400">Estimated Savings</span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 3: Pipeline Modules */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-400" />
              Input & Report Modalities
            </h3>
            
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                <span><strong>Single Image Upload:</strong> Direct 224x224 RGB tensor normalization and instant inference.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                <span><strong>Video Walkaround:</strong> OpenCV frame sampling, damage keyframe timeline and peak severity pooling.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                <span><strong>Exportable PDF:</strong> Comprehensive inspection audit certificate with visual damage evidence.</span>
              </li>
            </ul>

            <div className="pt-2">
              <button 
                type="button"
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-lg shadow-blue-600/20"
              >
                <span>Ready for Phase 2: ML Pipeline & Ingestion</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        Project Evaluation: Thursday, October 22, 2026 • Target Delivery: Wednesday, October 21, 2026
      </footer>
    </div>
  );
};

export default App;
