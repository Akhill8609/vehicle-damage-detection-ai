import React, { useState } from 'react';
import { InspectionRecord } from '../types';
import { SeverityBadge } from './Badge';
import { deleteAssessment } from '../api';
import { Clock, ArrowRight, ShieldCheck, Trash2, AlertTriangle, Loader2 } from 'lucide-react';

interface RecentInspectionsTableProps {
  records: InspectionRecord[];
  onSelectRecord: (record: InspectionRecord) => void;
  onNewInspection: () => void;
  onDeleteRecord?: (id: string) => void;
}

export const RecentInspectionsTable: React.FC<RecentInspectionsTableProps> = ({
  records,
  onSelectRecord,
  onNewInspection,
  onDeleteRecord,
}) => {
  const [confirmDeleteRecord, setConfirmDeleteRecord] = useState<InspectionRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteRecord) return;
    const targetId = confirmDeleteRecord.id;
    try {
      setDeletingId(targetId);
      await deleteAssessment(targetId);
      setConfirmDeleteRecord(null);
      if (onDeleteRecord) {
        onDeleteRecord(targetId);
      }
    } catch (err) {
      console.error('Failed to delete inspection:', err);
    } finally {
      setDeletingId(null);
    }
  };

  if (records.length === 0) {
    return (
      <div className="surface-card rounded-2xl p-10 text-center border-dashed border border-white/15 bg-[#121924]">
        <div className="w-12 h-12 rounded-xl bg-white/5 text-white/40 mx-auto flex items-center justify-center mb-3 border border-white/10">
          <ShieldCheck className="w-6 h-6 text-cobalt-400" />
        </div>
        <h4 className="text-sm font-bold text-white">No inspections logged yet</h4>
        <p className="text-xs text-white/50 max-w-sm mx-auto mt-1 mb-4 leading-relaxed">
          Start your first deep learning damage assessment by uploading a vehicle photograph.
        </p>
        <button
          onClick={onNewInspection}
          className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/25 transition-all"
        >
          Start Inspection
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl overflow-hidden border border-white/10 bg-[#121924]">
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.01]">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white">Recent Vehicle Assessments</h3>
          <p className="text-xs text-white/50">Live AI evaluations and benchmarked repair scopes</p>
        </div>
        <span className="text-xs font-mono text-white/40 font-medium tabular-nums px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
          {records.length} records
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/[0.02] border-b border-white/10 text-[11px] font-semibold text-white/40 uppercase tracking-wider">
              <th className="py-3 px-6">Vehicle Identity</th>
              <th className="py-3 px-6">Body Segment</th>
              <th className="py-3 px-6">Diagnosed Severity</th>
              <th className="py-3 px-6">Model Confidence</th>
              <th className="py-3 px-6">Inference Latency</th>
              <th className="py-3 px-6">Timestamp</th>
              <th className="py-3 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {records.map((r) => {
              const dateStr = new Date(r.timestamp).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              const isDeleting = deletingId === r.id;

              return (
                <tr
                  key={r.id}
                  onClick={() => onSelectRecord(r)}
                  className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                >
                  <td className="py-3.5 px-6">
                    <div className="font-semibold text-white group-hover:text-cobalt-400 font-mono transition-colors flex items-center gap-1.5">
                      <span>{r.vehicle_identifier}</span>
                      {r.media_type === 'video' && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cobalt-500/20 text-cobalt-300 border border-cobalt-500/30 uppercase font-bold">
                          Video
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/50 font-sans">{r.vehicle_make_model}</div>
                  </td>

                  <td className="py-3.5 px-6">
                    <span className="capitalize px-2 py-0.5 rounded bg-white/5 text-white/70 font-mono text-[11px] border border-white/10">
                      {r.vehicle_category}
                    </span>
                  </td>

                  <td className="py-3.5 px-6">
                    <SeverityBadge severity={r.predicted_class} size="sm" />
                  </td>

                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-2">
                      <div className="w-14 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-cobalt-500 rounded-full"
                          style={{ width: `${Math.min(100, Math.round(r.confidence * 100))}%` }}
                        />
                      </div>
                      <span className="font-semibold text-white font-mono tabular-nums">
                        {Math.round(r.confidence * 100)}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-6 font-mono text-white/50 text-[11px] tabular-nums">
                    {Math.round(r.inference_time_ms)} ms
                  </td>

                  <td className="py-3.5 px-6 text-white/50 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-white/30" />
                      <span>{dateStr}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteRecord(r);
                        }}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-rose-500/10 hover:border-rose-500/30 text-white/40 hover:text-rose-400 transition-colors disabled:opacity-50"
                        title="Delete this inspection"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRecord(r);
                        }}
                        className="inline-flex items-center gap-1 text-cobalt-400 hover:text-cobalt-300 font-semibold text-xs group-hover:translate-x-0.5 transition-transform ml-1"
                      >
                        <span>Review</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Confirmation Modal: Delete Record */}
      {confirmDeleteRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#121924] border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">Delete Inspection Record?</h3>
                <p className="text-xs text-white/50 font-mono">
                  {confirmDeleteRecord.vehicle_identifier} • {confirmDeleteRecord.id.slice(0, 8)}
                </p>
              </div>
            </div>

            <p className="text-xs text-white/70 leading-relaxed">
              Are you sure you want to permanently delete the inspection record for{' '}
              <strong className="text-white">{confirmDeleteRecord.vehicle_make_model}</strong>?
              This will remove all associated database entries, image files, and PDF reports.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRecord(null)}
                disabled={deletingId !== null}
                className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white/80 hover:text-white transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingId !== null}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/25 flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {deletingId ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Record</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecentInspectionsTable;