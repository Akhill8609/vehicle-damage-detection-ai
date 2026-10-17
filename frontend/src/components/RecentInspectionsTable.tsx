import React from 'react';
import { InspectionRecord } from '../types';
import { SeverityBadge } from './Badge';
import { Car, Clock, ArrowRight } from 'lucide-react';

interface RecentInspectionsTableProps {
  records: InspectionRecord[];
  onSelectRecord: (record: InspectionRecord) => void;
  onNewInspection: () => void;
}

export const RecentInspectionsTable: React.FC<RecentInspectionsTableProps> = ({
  records,
  onSelectRecord,
  onNewInspection,
}) => {
  if (records.length === 0) {
    return (
      <div className="surface-card rounded-2xl p-8 text-center border-dashed border-2 border-slate-200">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
          <Car className="w-6 h-6" />
        </div>
        <h4 className="text-base font-bold text-navy-950">No inspections logged yet</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
          Start your first deep learning damage assessment by uploading a vehicle photograph.
        </p>
        <button
          onClick={onNewInspection}
          className="px-4 py-2 rounded-lg bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold shadow-xs"
        >
          Start Inspection
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-navy-950">Recent Vehicle Assessments</h3>
          <p className="text-xs text-slate-500">Live AI evaluations and benchmarked repair scopes</p>
        </div>
        <span className="text-xs text-slate-400 font-medium">{records.length} logged records</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-6">Vehicle</th>
              <th className="py-3 px-6">Category</th>
              <th className="py-3 px-6">Severity Tier</th>
              <th className="py-3 px-6">Confidence</th>
              <th className="py-3 px-6">Latency</th>
              <th className="py-3 px-6">Date & Time</th>
              <th className="py-3 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {records.map((r) => {
              const dateStr = new Date(r.timestamp).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <tr
                  key={r.id}
                  onClick={() => onSelectRecord(r)}
                  className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                >
                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                        <Car className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-navy-950 group-hover:text-electric-600 transition-colors">
                          {r.vehicle_identifier}
                        </div>
                        <div className="text-[11px] text-slate-500">{r.vehicle_make_model}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-6">
                    <span className="capitalize px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                      {r.vehicle_category}
                    </span>
                  </td>

                  <td className="py-3.5 px-6">
                    <SeverityBadge severity={r.predicted_class} size="sm" />
                  </td>

                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-electric-600 rounded-full"
                          style={{ width: `${Math.min(100, Math.round(r.confidence * 100))}%` }}
                        />
                      </div>
                      <span className="font-semibold text-navy-950 font-mono">
                        {Math.round(r.confidence * 100)}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-6 font-mono text-slate-600 text-[11px]">
                    {Math.round(r.inference_time_ms)} ms
                  </td>

                  <td className="py-3.5 px-6 text-slate-500 text-[11px] flex items-center gap-1.5 pt-4">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {dateStr}
                  </td>

                  <td className="py-3.5 px-6 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRecord(r);
                      }}
                      className="inline-flex items-center gap-1 text-electric-600 hover:text-electric-800 font-semibold text-xs group-hover:translate-x-0.5 transition-transform"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
