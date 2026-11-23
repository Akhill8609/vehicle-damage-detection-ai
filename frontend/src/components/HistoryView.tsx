import React, { useState } from 'react';
import { InspectionRecord } from '../types';
import { SeverityBadge } from './Badge';
import { downloadReportPdf, deleteAssessment, deleteAllAssessments } from '../api';
import {
  Search,
  Filter,
  ArrowRight,
  PlusCircle,
  FileText,
  Loader2,
  RefreshCw,
  Database,
  Trash2,
  AlertTriangle,
  FileSearch,
} from 'lucide-react';

interface HistoryViewProps {
  records: InspectionRecord[];
  onSelectRecord: (record: InspectionRecord) => void;
  onNewInspection: () => void;
  onRefresh?: () => void;
  loading?: boolean;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  records,
  onSelectRecord,
  onNewInspection,
  onRefresh,
  loading = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteRecord, setConfirmDeleteRecord] = useState<InspectionRecord | null>(null);
  const [isConfirmDeleteAllOpen, setIsConfirmDeleteAllOpen] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.vehicle_identifier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.vehicle_make_model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeverity = severityFilter === 'all' || r.predicted_class === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const handleDownloadPdf = async (id: string, vehicleId: string) => {
    try {
      setDownloadingId(id);
      const safeId = vehicleId.replace(/[^a-zA-Z0-9_-]/g, '_');
      await downloadReportPdf(id, `Inspection_Report_${safeId}_${id.slice(0, 8)}.pdf`);
    } catch (err) {
      console.error('Failed to download PDF:', err);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDeleteSingle = async () => {
    if (!confirmDeleteRecord) return;
    const targetId = confirmDeleteRecord.id;
    try {
      setDeletingId(targetId);
      await deleteAssessment(targetId);
      setConfirmDeleteRecord(null);
      if (onRefresh) {
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to delete inspection:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmDeleteAll = async () => {
    try {
      setIsDeletingAll(true);
      await deleteAllAssessments();
      setIsConfirmDeleteAllOpen(false);
      if (onRefresh) {
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to delete all inspections:', err);
    } finally {
      setIsDeletingAll(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Registry Header */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-7 relative overflow-hidden backdrop-blur-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-cobalt-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-cobalt-500/10 text-cobalt-400 border border-cobalt-500/20">
              AUDIT LOG
            </span>
            <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
              <Database className="w-3 h-3 text-emerald-400" />
              SQLite Persistent
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Car Inspection History
          </h1>
          <p className="text-xs text-white/60 mt-1 max-w-2xl leading-relaxed">
            Historical log of deep learning vehicle damage assessments, softmax probability distributions, and calibrated repair estimates.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-center relative z-10 shrink-0 flex-wrap">
          {records.length > 0 && (
            <button
              onClick={() => setIsConfirmDeleteAllOpen(true)}
              disabled={loading || isDeletingAll}
              className="px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-300 hover:text-rose-200 transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              title="Delete all inspection records"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All</span>
            </button>
          )}

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white/80 hover:text-white transition-all flex items-center gap-1.5 disabled:opacity-50"
              title="Refresh database records"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cobalt-400 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}

          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/20 flex items-center gap-2 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Inspection</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Controls Toolbar */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search registration, make/model, or ID..."
            className="w-full text-xs pl-10 pr-3.5 py-2 rounded-xl border border-white/15 bg-[#0a0f18] text-white placeholder-white/40 focus:border-cobalt-500 focus:outline-none transition-all"
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
          <div className="flex items-center gap-2.5">
            <Filter className="w-3.5 h-3.5 text-white/40 shrink-0" />
            <span className="text-xs text-white/60 font-medium">Damage Tier:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-xl border border-white/15 bg-[#0a0f18] text-white focus:outline-none focus:border-cobalt-500 cursor-pointer"
            >
              <option value="all" className="bg-[#0d1219] text-white">All Tiers (4 Classes)</option>
              <option value="undamaged" className="bg-[#0d1219] text-white">Undamaged Only</option>
              <option value="minor" className="bg-[#0d1219] text-white">Minor Damage Only</option>
              <option value="moderate" className="bg-[#0d1219] text-white">Moderate Severity Only</option>
              <option value="severe" className="bg-[#0d1219] text-white">Severe Damage Only</option>
            </select>
          </div>

          <span className="text-xs font-mono text-white/40 tabular-nums">
            {filteredRecords.length} of {records.length} records
          </span>
        </div>
      </div>

      {/* Empty State vs Inspection Table */}
      {filteredRecords.length === 0 ? (
        <div className="bg-[#121924] border border-dashed border-white/15 rounded-2xl p-12 text-center shadow-card">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 text-cobalt-400 flex items-center justify-center mx-auto mb-4 shadow-subtle">
            <FileSearch className="w-7 h-7" />
          </div>
          <h4 className="text-base font-bold text-white">
            {records.length === 0 ? 'No Vehicle Inspections Yet' : 'No Matching Inspections'}
          </h4>
          <p className="text-xs text-white/50 max-w-sm mx-auto mt-1 mb-5 leading-relaxed">
            {records.length === 0
              ? 'Initiate an AI-powered vehicle inspection with MobileNetV2 damage severity detection and Indian car repair pricing.'
              : 'Try adjusting search terms or clearing your damage severity filters.'}
          </p>
          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/20 inline-flex items-center gap-2 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Start New Inspection</span>
          </button>
        </div>
      ) : (
        <div className="bg-[#121924] border border-white/10 rounded-2xl overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0a0f18] border-b border-white/10 text-[11px] font-semibold text-white/50 uppercase tracking-wider">
                  <th className="py-3 px-5">Inspection ID</th>
                  <th className="py-3 px-5">Vehicle Identity</th>
                  <th className="py-3 px-5">Segment</th>
                  <th className="py-3 px-5">Severity Verdict</th>
                  <th className="py-3 px-5">Softmax Conf.</th>
                  <th className="py-3 px-5">Latency</th>
                  <th className="py-3 px-5">Logged At</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredRecords.map((r) => {
                  const dateFormatted = new Date(r.timestamp).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  const isDownloading = downloadingId === r.id;
                  const isDeleting = deletingId === r.id;

                  return (
                    <tr
                      key={r.id}
                      onClick={() => onSelectRecord(r)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-5 font-mono text-white/40 text-[11px]">
                        {r.id.slice(0, 8)}...
                      </td>

                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-white group-hover:text-cobalt-400 transition-colors flex items-center gap-1.5 font-mono">
                          <span>{r.vehicle_identifier}</span>
                          {r.media_type === 'video' && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cobalt-500/20 text-cobalt-300 border border-cobalt-500/30 uppercase font-bold">
                              Video
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-white/50">{r.vehicle_make_model}</div>
                      </td>

                      <td className="py-3.5 px-5">
                        <span className="capitalize px-2.5 py-0.5 rounded-md bg-white/5 text-white/70 border border-white/10 font-mono text-[11px]">
                          {r.vehicle_category}
                        </span>
                      </td>

                      <td className="py-3.5 px-5">
                        <SeverityBadge severity={r.predicted_class} size="sm" />
                      </td>

                      <td className="py-3.5 px-5 font-mono font-bold text-white tabular-nums">
                        {Math.round(r.confidence * 100)}%
                      </td>

                      <td className="py-3.5 px-5 font-mono text-white/50 text-[11px] tabular-nums">
                        {Math.round(r.inference_time_ms)} ms
                      </td>

                      <td className="py-3.5 px-5 text-white/50 text-[11px]">
                        {dateFormatted}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadPdf(r.id, r.vehicle_identifier);
                            }}
                            disabled={isDownloading}
                            className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors disabled:opacity-50"
                            title="Download PDF Inspection Report"
                          >
                            {isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-cobalt-400" />
                            ) : (
                              <FileText className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteRecord(r);
                            }}
                            disabled={isDeleting}
                            className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-rose-500/10 hover:border-rose-500/30 text-white/50 hover:text-rose-400 transition-colors disabled:opacity-50"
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
        </div>
      )}

      {/* Confirmation Modal: Delete Single Inspection */}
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
              This will safely remove all database entries, stored photos, Grad-CAM heatmaps, and generated PDF reports.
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
                onClick={handleConfirmDeleteSingle}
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

      {/* Confirmation Modal: Delete All Inspections */}
      {isConfirmDeleteAllOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#121924] border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">Clear All Inspections?</h3>
                <p className="text-xs text-rose-300 font-mono">
                  {records.length} records will be deleted permanently
                </p>
              </div>
            </div>

            <p className="text-xs text-white/70 leading-relaxed">
              This will permanently wipe all <strong className="text-white">{records.length}</strong> vehicle inspection records from the persistent SQLite database, along with all uploaded images, video frame directories, and PDF reports. This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmDeleteAllOpen(false)}
                disabled={isDeletingAll}
                className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white/80 hover:text-white transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAll}
                disabled={isDeletingAll}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/25 flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {isDeletingAll ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Wiping All...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All Records</span>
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

export default HistoryView;