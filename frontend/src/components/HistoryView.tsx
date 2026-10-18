import React, { useState } from 'react';
import { InspectionRecord } from '../types';
import { SeverityBadge } from './Badge';
import { downloadReportPdf } from '../api';
import {
  Search,
  Filter,
  ArrowRight,
  PlusCircle,
  FileText,
  Loader2,
  RefreshCw,
  Database,
  ShieldCheck,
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

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Registry Header */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-7 relative overflow-hidden backdrop-blur-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-cobalt-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-cobalt-500/10 text-cobalt-400 border border-cobalt-500/20">
              AUDIT REGISTRY
            </span>
            <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
              <Database className="w-3 h-3 text-emerald-400" />
              SQLite Persistent
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Vehicle Inspection Audit Records
          </h1>
          <p className="text-xs text-white/60 mt-1 max-w-2xl leading-relaxed">
            Historical audit log of deep learning assessments, softmax probability distributions, and repair scopes.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center relative z-10 shrink-0">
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

      {/* Audit Registry Table */}
      {filteredRecords.length === 0 ? (
        <div className="bg-[#121924] border border-dashed border-white/15 rounded-2xl p-12 text-center">
          <ShieldCheck className="w-12 h-12 text-white/20 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-white">No matching inspection records</h4>
          <p className="text-xs text-white/50 max-w-sm mx-auto mt-1 mb-5">
            Try adjusting search terms, clearing filters, or initiate a new vehicle damage evaluation.
          </p>
          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/20"
          >
            Start New Inspection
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
                        <div className="font-semibold text-white group-hover:text-cobalt-400 transition-colors">
                          {r.vehicle_identifier}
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
                        <div className="flex items-center justify-end gap-2.5">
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
                              onSelectRecord(r);
                            }}
                            className="inline-flex items-center gap-1 text-cobalt-400 hover:text-cobalt-300 font-semibold text-xs group-hover:translate-x-0.5 transition-transform"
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
    </div>
  );
};
