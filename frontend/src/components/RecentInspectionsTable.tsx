import React, { useState } from 'react';
import { InspectionRecord } from '../types';
import { SeverityBadge } from './Badge';
import { deleteAssessment } from '../api';
import { Clock, ArrowRight, ShieldCheck, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { SpotlightCard } from './motion';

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
      <SpotlightCard className="p-10 text-center border-dashed border border-white/10 bg-[#050811]/90">
        <div className="w-12 h-12 rounded-2xl bg-white/[0.04] text-[#2997FF] mx-auto flex items-center justify-center mb-3 border border-white/[0.08]">
          <ShieldCheck className="w-6 h-6 text-[#2997FF]" />
        </div>
        <h4 className="text-sm font-bold text-white">No inspections logged yet</h4>
        <p className="text-xs text-[#86868B] max-w-sm mx-auto mt-1 mb-4 leading-relaxed">
          Start your first deep learning damage assessment by uploading a vehicle photograph.
        </p>
        <button
          type="button"
          onClick={onNewInspection}
          className="px-5 py-2.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-md transition-all"
        >
          Start Inspection
        </button>
      </SpotlightCard>
    );
  }

  return (
    <>
      <SpotlightCard className="p-0 overflow-hidden bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08]">
        <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">Recent Vehicle Assessments</h3>
            <p className="text-xs text-[#86868B]">Live AI evaluations and benchmarked repair scopes</p>
          </div>
          <span className="text-xs font-mono text-[#86868B] font-medium tabular-nums px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
            {records.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-black/60 border-b border-white/[0.06] text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                <th className="py-3 px-6">Vehicle Identity</th>
                <th className="py-3 px-6">Body Segment</th>
                <th className="py-3 px-6">Diagnosed Severity</th>
                <th className="py-3 px-6">Model Confidence</th>
                <th className="py-3 px-6">Inference Latency</th>
                <th className="py-3 px-6">Timestamp</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-xs">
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
                      <div className="font-semibold text-white group-hover:text-[#2997FF] font-mono transition-colors flex items-center gap-1.5">
                        <span>{r.vehicle_identifier}</span>
                        {r.media_type === 'video' && (
                          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-[#2997FF]/20 text-[#2997FF] border border-[#2997FF]/30 uppercase font-bold">
                            Video
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#86868B]">{r.vehicle_make_model}</div>
                    </td>

                    <td className="py-3.5 px-6">
                      <span className="capitalize px-2.5 py-0.5 rounded-full bg-white/[0.04] text-[#86868B] font-mono text-[11px] border border-white/[0.08]">
                        {r.vehicle_category}
                      </span>
                    </td>

                    <td className="py-3.5 px-6">
                      <SeverityBadge severity={r.predicted_class} size="sm" />
                    </td>

                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-2">
                        <div className="w-14 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className="h-full bg-[#2997FF] rounded-full"
                            style={{ width: `${Math.min(100, Math.round(r.confidence * 100))}%` }}
                          />
                        </div>
                        <span className="font-semibold text-white font-mono tabular-nums">
                          {Math.round(r.confidence * 100)}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-6 font-mono text-[#86868B] text-[11px] tabular-nums">
                      {Math.round(r.inference_time_ms)} ms
                    </td>

                    <td className="py-3.5 px-6 text-[#86868B] text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-[#86868B]/70" />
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
                          className="p-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-rose-500/20 hover:border-rose-500/40 text-[#86868B] hover:text-rose-400 transition-colors disabled:opacity-50"
                          title="Delete inspection"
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
                          className="inline-flex items-center gap-1 text-[#2997FF] hover:text-[#5AC8FA] font-semibold text-xs group-hover:translate-x-0.5 transition-transform ml-1"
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
      </SpotlightCard>

      {/* Confirmation Modal */}
      {confirmDeleteRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="bg-[#050811] border border-white/[0.12] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">Delete Inspection Record?</h3>
                <p className="text-xs text-[#86868B] font-mono">
                  {confirmDeleteRecord.vehicle_identifier} • {confirmDeleteRecord.id.slice(0, 8)}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#86868B] leading-relaxed">
              Are you sure you want to permanently delete the inspection record for{' '}
              <strong className="text-white">{confirmDeleteRecord.vehicle_make_model}</strong>?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRecord(null)}
                disabled={deletingId !== null}
                className="px-4 py-2 rounded-full border border-white/10 hover:bg-white/[0.04] text-xs font-medium text-[#86868B] hover:text-white transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingId !== null}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/25 flex items-center gap-1.5 transition-all disabled:opacity-50"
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
    </>
  );
};

export default RecentInspectionsTable;
