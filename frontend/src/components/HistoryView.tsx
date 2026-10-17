import React, { useState } from 'react';
import { InspectionRecord } from '../types';
import { SeverityBadge } from './Badge';
import { downloadReportPdf } from '../api';
import {
  Search,
  Filter,
  Car,
  ArrowRight,
  History,
  PlusCircle,
  FileText,
  Loader2,
  RefreshCw,
  Database,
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
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="surface-card rounded-2xl p-6 border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="badge-pill bg-slate-100 text-slate-700 border border-slate-200">
              <History className="w-3.5 h-3.5 text-slate-500" />
              Inspection Registry
            </span>
            <span className="badge-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Database className="w-3 h-3 text-emerald-600" />
              SQLite Persistent
            </span>
          </div>
          <h2 className="text-xl font-bold text-navy-950">Vehicle Inspection Audit History</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Database of AI severity assessments, confidence distributions, and comparative repair logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-center">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              title="Refresh database records"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}

          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-xl bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Inspection</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="surface-card rounded-2xl p-4 border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by registration, make/model, or UUID..."
            className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-electric-500 focus:ring-1 focus:ring-electric-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-500">Filter Tier:</span>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-950 focus:outline-none focus:ring-1 focus:ring-electric-500"
          >
            <option value="all">All Tiers (4 Classes)</option>
            <option value="undamaged">Undamaged Only</option>
            <option value="minor">Minor Severity Only</option>
            <option value="moderate">Moderate Severity Only</option>
            <option value="severe">Severe Damage Only</option>
          </select>
        </div>
      </div>

      {/* Records Table */}
      {filteredRecords.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center border-dashed border-2 border-slate-200">
          <Car className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-navy-950">No matching inspection records found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            Try adjusting your search criteria or trigger a new vehicle inspection.
          </p>
          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-lg bg-electric-600 text-white text-xs font-semibold shadow-xs"
          >
            Start New Inspection
          </button>
        </div>
      ) : (
        <div className="surface-card rounded-2xl overflow-hidden border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-6">Inspection ID</th>
                  <th className="py-3 px-6">Vehicle</th>
                  <th className="py-3 px-6">Segment</th>
                  <th className="py-3 px-6">Predicted Severity</th>
                  <th className="py-3 px-6">Model Confidence</th>
                  <th className="py-3 px-6">Latency</th>
                  <th className="py-3 px-6">Logged At</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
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
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-6 font-mono font-medium text-slate-500">
                        {r.id.slice(0, 8)}...
                      </td>

                      <td className="py-3.5 px-6">
                        <div className="font-bold text-navy-950 group-hover:text-electric-600 transition-colors">
                          {r.vehicle_identifier}
                        </div>
                        <div className="text-[11px] text-slate-500">{r.vehicle_make_model}</div>
                      </td>

                      <td className="py-3.5 px-6">
                        <span className="capitalize px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                          {r.vehicle_category}
                        </span>
                      </td>

                      <td className="py-3.5 px-6">
                        <SeverityBadge severity={r.predicted_class} size="sm" />
                      </td>

                      <td className="py-3.5 px-6 font-mono font-bold text-navy-950">
                        {Math.round(r.confidence * 100)}%
                      </td>

                      <td className="py-3.5 px-6 font-mono text-slate-500 text-[11px]">
                        {Math.round(r.inference_time_ms)} ms
                      </td>

                      <td className="py-3.5 px-6 text-slate-500 text-[11px]">
                        {dateFormatted}
                      </td>

                      <td className="py-3.5 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadPdf(r.id, r.vehicle_identifier);
                            }}
                            disabled={isDownloading}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-navy-950 transition-colors disabled:opacity-50"
                            title="Download PDF Inspection Report"
                          >
                            {isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-electric-600" />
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
                            className="inline-flex items-center gap-1 text-electric-600 hover:text-electric-800 font-semibold text-xs group-hover:translate-x-0.5 transition-transform"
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
