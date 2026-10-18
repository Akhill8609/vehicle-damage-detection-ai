import React, { useState, useEffect } from 'react';
import {
  SeverityClass,
  VehicleCategory,
  ComparativeCostEstimate,
} from '../types';
import { calculateCostEstimate, calculateCostEstimateApi, VEHICLE_MULTIPLIERS } from '../api';
import {
  Clock,
  TrendingDown,
  Building2,
  Store,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface CostComparisonViewProps {
  initialSeverity?: SeverityClass;
  initialCategory?: VehicleCategory;
  onNewInspection: () => void;
}

export const CostComparisonView: React.FC<CostComparisonViewProps> = ({
  initialSeverity = 'moderate',
  initialCategory = 'sedan',
  onNewInspection,
}) => {
  const [severity, setSeverity] = useState<SeverityClass>(initialSeverity);
  const [category, setCategory] = useState<VehicleCategory>(initialCategory);
  const [estimate, setEstimate] = useState<ComparativeCostEstimate>(() =>
    calculateCostEstimate(initialSeverity, initialCategory)
  );

  useEffect(() => {
    let isMounted = true;
    calculateCostEstimateApi(severity, category).then((res) => {
      if (isMounted) {
        setEstimate(res);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [severity, category]);

  const severityOptions: { id: SeverityClass; label: string }[] = [
    { id: 'undamaged', label: 'Undamaged' },
    { id: 'minor', label: 'Minor' },
    { id: 'moderate', label: 'Moderate' },
    { id: 'severe', label: 'Severe' },
  ];

  const isUndamaged = severity === 'undamaged';

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Header & Configuration Controls */}
      <div className="surface-card rounded-2xl p-6 border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="badge-pill bg-emerald-50 text-emerald-800 border border-emerald-200 mb-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
              {isUndamaged
                ? 'Automotive Inspection & Diagnostic Fees'
                : 'Automotive Repair Economics Engine'}
            </span>
            <h2 className="text-xl font-bold text-navy-950">
              Authorized Service Center vs. Local Workshop Benchmarking
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isUndamaged
                ? 'Algorithmic inspection and assessment fee comparison for undamaged vehicles. No physical repairs or replacement parts are required.'
                : 'Algorithmic repair cost comparison calibrated to OEM parts, labor norms, and multi-brand workshop rates.'}
            </p>
          </div>

          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-xl bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 self-start md:self-center"
          >
            <span>Run New AI Assessment</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Dynamic Controls Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          {/* Severity Class Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Damage Tier:</span>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              {severityOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSeverity(opt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    severity === opt.id
                      ? 'bg-white text-navy-950 shadow-xs'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vehicle Category Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Vehicle Segment:</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as VehicleCategory)}
              className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-medium text-navy-900 focus:outline-none focus:ring-1 focus:ring-electric-500 capitalize"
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

      {/* Comparative Savings / Inspection Fee Difference Callout */}
      {estimate.savings_amount > 0 && (
        <div
          className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isUndamaged
              ? 'bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-transparent border border-sky-500/20'
              : 'bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isUndamaged
                  ? 'bg-sky-100 text-sky-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isUndamaged ? (
                <ShieldCheck className="w-5 h-5 text-sky-600" />
              ) : (
                <TrendingDown className="w-5 h-5 text-emerald-600" />
              )}
            </div>
            <div>
              <h4
                className={`text-sm font-bold ${
                  isUndamaged ? 'text-slate-950' : 'text-emerald-950'
                }`}
              >
                {isUndamaged
                  ? 'Inspection Fee Difference'
                  : 'Potential Savings with Verified Multibrand Workshop'}
              </h4>
              <p
                className={`text-xs ${
                  isUndamaged ? 'text-slate-700' : 'text-emerald-800'
                }`}
              >
                {isUndamaged ? (
                  <>
                    No repair indicated by AI assessment. Selecting a verified multibrand workshop for diagnostic assessment
                    offers an inspection fee difference of{' '}
                    <strong className="font-extrabold text-navy-950">
                      ₹{estimate.savings_amount.toLocaleString('en-IN')}
                    </strong>{' '}
                    ({estimate.savings_percentage}%) compared to authorized dealership assessment rates. Parts and labour costs are ₹0.
                  </>
                ) : (
                  <>
                    Save approximately{' '}
                    <strong className="font-extrabold text-emerald-900">
                      ₹{estimate.savings_amount.toLocaleString('en-IN')}
                    </strong>{' '}
                    ({estimate.savings_percentage}%) compared to dealership list prices for identical repair scope.
                  </>
                )}
              </p>
            </div>
          </div>
          <span
            className={`self-start sm:self-auto text-xs font-extrabold px-3 py-1.5 rounded-full font-mono shrink-0 ${
              isUndamaged
                ? 'bg-slate-800 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {isUndamaged
              ? `${estimate.savings_percentage}% Fee Difference`
              : `${estimate.savings_percentage}% Cost Reduction`}
          </span>
        </div>
      )}

      {/* Side-by-Side Dual Cost Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Authorized Service Center */}
        <div className="surface-card rounded-2xl p-6 border-slate-200 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-navy-950">Authorized Dealership</h3>
                  <p className="text-[11px] text-slate-500">OEM genuine parts & factory paint booth</p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                OEM Warranty
              </span>
            </div>

            {/* Total Cost Primary Metric */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] text-slate-400 font-semibold uppercase">
                {isUndamaged ? 'Total Inspection Outlay' : 'Total Estimated Outlay'}
              </span>
              <div className="text-3xl font-extrabold text-navy-950 font-mono">
                ₹{estimate.authorized.total_cost.toLocaleString('en-IN')}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Estimated Turnaround: <strong>{estimate.authorized.turnaround_days} working days</strong>
                </span>
              </div>
            </div>

            {/* Itemized Breakdown Table */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-600">
                <span>Inspection & Assessment Fee:</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{estimate.authorized.inspection_fee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-600">
                <span>OEM Replacement Parts:</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{estimate.authorized.parts_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-600">
                <span>Factory Labor & Paint Booth:</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{estimate.authorized.labor_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-t border-slate-200 font-bold text-navy-950">
                <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Estimated Outlay:'}</span>
                <span className="font-mono">
                  ₹{estimate.authorized.total_cost.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Scope description */}
            <div className="p-3 rounded-xl bg-slate-50 text-[11px] text-slate-600">
              <strong className="block text-navy-900 mb-0.5">
                {isUndamaged ? 'Recommended Inspection Scope:' : 'Recommended Dealership Scope:'}
              </strong>
              {estimate.authorized.repair_scope}
            </div>
          </div>
        </div>

        {/* Card 2: Verified Local Workshop */}
        <div className="surface-card rounded-2xl p-6 border-electric-200 bg-white flex flex-col justify-between relative overflow-hidden shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-electric-50 text-electric-600">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-navy-950">Local Multibrand Workshop</h3>
                  <p className="text-[11px] text-slate-500">OES panels, beating & high-grade 2K paint</p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Value Choice
              </span>
            </div>

            {/* Total Cost Primary Metric */}
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
              <span className="text-[11px] text-emerald-700 font-semibold uppercase">
                {isUndamaged ? 'Total Inspection Outlay' : 'Total Estimated Outlay'}
              </span>
              <div className="text-3xl font-extrabold text-emerald-950 font-mono">
                ₹{estimate.local.total_cost.toLocaleString('en-IN')}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-800 pt-1">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Estimated Turnaround: <strong>{estimate.local.turnaround_days} working days</strong>
                </span>
              </div>
            </div>

            {/* Itemized Breakdown Table */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-600">
                <span>Inspection & Assessment Fee:</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{estimate.local.inspection_fee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-600">
                <span>OES / Aftermarket Quality Parts:</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{estimate.local.parts_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-600">
                <span>Workshop Labor & 2K Finishing:</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{estimate.local.labor_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-t border-emerald-200 font-bold text-emerald-950">
                <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Estimated Outlay:'}</span>
                <span className="font-mono">
                  ₹{estimate.local.total_cost.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Scope description */}
            <div className="p-3 rounded-xl bg-slate-50 text-[11px] text-slate-600">
              <strong className="block text-navy-900 mb-0.5">
                {isUndamaged ? 'Recommended Inspection Scope:' : 'Recommended Workshop Scope:'}
              </strong>
              {estimate.local.repair_scope}
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimers & Methodology Card */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-2">
        <div className="flex items-center gap-2 text-slate-700 font-semibold">
          <ShieldCheck className="w-4 h-4 text-electric-600" />
          <span>Pricing Basis & Estimation Assumptions</span>
        </div>
        <p className="text-[11px] leading-relaxed">
          {estimate.estimate_disclaimer ||
            'All repair cost figures are algorithmic baseline estimates derived from configurable industry assumptions for comparative academic evaluation. They do not constitute binding commercial quotations, formal insurance claim adjustments, or physical component defect verifications.'}
        </p>
      </div>
    </div>
  );
};
