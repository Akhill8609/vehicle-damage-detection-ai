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
  Info,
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
  const [selectedCarModel, setSelectedCarModel] = useState<string>('Custom Segment Default');
  const [estimate, setEstimate] = useState<ComparativeCostEstimate>(() =>
    calculateCostEstimate(initialSeverity, initialCategory)
  );

  const popularIndianCars: { model: string; category: VehicleCategory; ex: string }[] = [
    { model: 'Custom Segment Default', category: 'sedan', ex: '-' },
    { model: 'Maruti Suzuki Swift', category: 'hatchback', ex: '₹6.5L' },
    { model: 'Hyundai i20', category: 'hatchback', ex: '₹7.0L' },
    { model: 'Tata Altroz', category: 'hatchback', ex: '₹6.6L' },
    { model: 'Honda City', category: 'sedan', ex: '₹12.1L' },
    { model: 'Hyundai Verna', category: 'sedan', ex: '₹11.0L' },
    { model: 'Maruti Suzuki Dzire', category: 'sedan', ex: '₹6.6L' },
    { model: 'Kia Seltos', category: 'suv', ex: '₹10.9L' },
    { model: 'Hyundai Creta', category: 'suv', ex: '₹11.0L' },
    { model: 'Tata Nexon', category: 'suv', ex: '₹8.0L' },
    { model: 'Mahindra XUV700', category: 'suv', ex: '₹14.0L' },
    { model: 'Toyota Fortuner', category: 'suv', ex: '₹33.4L' },
    { model: 'BMW 3 Series', category: 'luxury', ex: '₹60.6L' },
    { model: 'Mercedes-Benz C-Class', category: 'luxury', ex: '₹61.8L' },
    { model: 'Audi A4', category: 'luxury', ex: '₹46.0L' },
  ];

  const handleCarSelect = (modelName: string) => {
    setSelectedCarModel(modelName);
    const found = popularIndianCars.find((c) => c.model === modelName);
    if (found && found.category) {
      setCategory(found.category);
    }
  };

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
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header & Configuration Controls */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-7 relative overflow-hidden backdrop-blur-sm space-y-6">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-cobalt-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-cobalt-500/10 text-cobalt-400 border border-cobalt-500/20">
                REPAIR ECONOMICS BENCHMARK
              </span>
              <span className="text-xs text-white/40">Baseline Matrix v1.0</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Authorized Service Center vs. Multibrand Workshop
            </h1>
            <p className="text-xs text-white/60 mt-1 max-w-2xl leading-relaxed">
              {isUndamaged
                ? 'Algorithmic inspection and diagnostic fee comparison for undamaged vehicles. No replacement parts or repair operations are required.'
                : 'Algorithmic repair cost comparison calibrated to OEM parts, labor norms, and multi-brand workshop rates across vehicle segments.'}
            </p>
          </div>

          <button
            onClick={onNewInspection}
            className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/20 flex items-center gap-2 self-start md:self-center transition-all shrink-0"
          >
            <span>Run New AI Assessment</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Dynamic Controls Bar */}
        <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 relative z-10">
          {/* Severity Class Selector */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-white/60 uppercase tracking-wider text-[11px]">
              Damage Tier:
            </span>
            <div className="flex bg-[#0a0f18] p-1 rounded-xl border border-white/10">
              {severityOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSeverity(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    severity === opt.id
                      ? 'bg-cobalt-600 text-white font-semibold shadow-sm'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Indian Car Model Quick Selector */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-white/60 uppercase tracking-wider text-[11px]">
              Indian Car Model:
            </span>
            <select
              value={selectedCarModel}
              onChange={(e) => handleCarSelect(e.target.value)}
              className="text-xs px-3.5 py-1.5 rounded-xl border border-white/15 bg-[#0a0f18] font-mono text-white focus:outline-none focus:border-cobalt-500 cursor-pointer"
            >
              {popularIndianCars.map((car) => (
                <option key={car.model} value={car.model} className="bg-[#0d1219] text-white">
                  {car.model} {car.ex !== '-' ? `(${car.ex})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Vehicle Category Selector */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-white/60 uppercase tracking-wider text-[11px]">
              Segment Multiplier:
            </span>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as VehicleCategory);
                setSelectedCarModel('Custom Segment Default');
              }}
              className="text-xs px-3.5 py-1.5 rounded-xl border border-white/15 bg-[#0a0f18] font-mono text-white focus:outline-none focus:border-cobalt-500 capitalize cursor-pointer"
            >
              {Object.entries(VEHICLE_MULTIPLIERS).map(([catKey, info]) => (
                <option key={catKey} value={catKey} className="bg-[#0d1219] text-white">
                  {catKey.toUpperCase()} ({info.multiplier.toFixed(2)}× benchmark)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Comparative Difference Callout */}
      {estimate.savings_amount > 0 && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isUndamaged
              ? 'bg-white/[0.03] border-white/10'
              : 'bg-emerald-950/20 border-emerald-500/30'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                isUndamaged
                  ? 'bg-white/5 border-white/10 text-white'
                  : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
              }`}
            >
              {isUndamaged ? (
                <ShieldCheck className="w-5 h-5 text-white/70" />
              ) : (
                <TrendingDown className="w-5 h-5 text-emerald-400" />
              )}
            </div>
            <div>
              <h4
                className={`text-xs sm:text-sm font-bold ${
                  isUndamaged ? 'text-white' : 'text-emerald-300'
                }`}
              >
                {isUndamaged
                  ? 'Inspection & Diagnostic Fee Difference'
                  : 'Potential Cost Reduction via Verified Multibrand Workshop'}
              </h4>
              <p
                className={`text-xs mt-0.5 leading-relaxed ${
                  isUndamaged ? 'text-white/60' : 'text-emerald-200/80'
                }`}
              >
                {isUndamaged ? (
                  <>
                    No repair required for pristine vehicles. Diagnostic safety checks at multibrand workshops show an inspection fee difference of{' '}
                    <strong className="font-mono font-bold text-white">
                      ₹{estimate.savings_amount.toLocaleString('en-IN')}
                    </strong>{' '}
                    ({estimate.savings_percentage}%). Parts and repair labor are strictly ₹0.
                  </>
                ) : (
                  <>
                    Indicative savings of approximately{' '}
                    <strong className="font-mono font-bold text-emerald-300">
                      ₹{estimate.savings_amount.toLocaleString('en-IN')}
                    </strong>{' '}
                    ({estimate.savings_percentage}%) compared to dealership list rates for equivalent repair scope.
                  </>
                )}
              </p>
            </div>
          </div>

          <span
            className={`self-start sm:self-auto text-xs font-mono font-bold px-3 py-1 rounded-full tabular-nums border shrink-0 ${
              isUndamaged
                ? 'bg-white/10 text-white border-white/20'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {isUndamaged
              ? `${estimate.savings_percentage}% Fee Difference`
              : `${estimate.savings_percentage}% Savings`}
          </span>
        </div>
      )}

      {/* Side-by-Side Dual Cost Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Authorized Service Center */}
        <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 hover:border-white/20 transition-all">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-cobalt-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">Authorized Dealership</h3>
                  <p className="text-[11px] text-white/50">OEM factory parts & dedicated baking booth</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/5 text-white/80 border border-white/10">
                OEM STANDARD
              </span>
            </div>

            {/* Total Cost Metric */}
            <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
              <span className="text-[11px] text-white/50 font-semibold uppercase tracking-wider">
                {isUndamaged ? 'Total Inspection Outlay' : 'Total Estimated Outlay'}
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                ₹{estimate.authorized.total_cost.toLocaleString('en-IN')}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-white/60 pt-0.5">
                <Clock className="w-3.5 h-3.5 text-white/40" />
                <span>
                  Turnaround: <strong className="text-white">{estimate.authorized.turnaround_days} working days</strong>
                </span>
              </div>
            </div>

            {/* Itemized Breakdown Table */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between py-2 border-b border-white/5 text-white/70">
                <span>Inspection & Diagnostic Fee:</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{estimate.authorized.inspection_fee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/5 text-white/70">
                <span>OEM Replacement Parts:</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{estimate.authorized.parts_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/5 text-white/70">
                <span>Factory Labor & Booth Refinishing:</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{estimate.authorized.labor_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-t border-white/15 font-bold text-white">
                <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Outlay:'}</span>
                <span className="font-mono tabular-nums text-sm">
                  ₹{estimate.authorized.total_cost.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Scope description */}
            <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 text-[11px] text-white/60 leading-relaxed">
              <strong className="block text-white font-semibold mb-1">
                {isUndamaged ? 'Inspection Protocol:' : 'Authorized Scope:'}
              </strong>
              {estimate.authorized.repair_scope}
            </div>
          </div>
        </div>

        {/* Card 2: Verified Local Workshop */}
        <div className="bg-[#121924] border border-emerald-500/20 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 hover:border-emerald-500/40 transition-all">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">Verified Multibrand Workshop</h3>
                  <p className="text-[11px] text-white/50">OES panels, beating & high-grade 2K paint</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                VALUE CHOICE
              </span>
            </div>

            {/* Total Cost Metric */}
            <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
              <span className="text-[11px] text-white/50 font-semibold uppercase tracking-wider">
                {isUndamaged ? 'Total Inspection Outlay' : 'Total Estimated Outlay'}
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-emerald-400 font-mono tabular-nums">
                ₹{estimate.local.total_cost.toLocaleString('en-IN')}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-white/60 pt-0.5">
                <Clock className="w-3.5 h-3.5 text-white/40" />
                <span>
                  Turnaround: <strong className="text-white">{estimate.local.turnaround_days} working days</strong>
                </span>
              </div>
            </div>

            {/* Itemized Breakdown Table */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between py-2 border-b border-white/5 text-white/70">
                <span>Inspection & Diagnostic Fee:</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{estimate.local.inspection_fee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/5 text-white/70">
                <span>OES / Aftermarket Quality Parts:</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{estimate.local.parts_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/5 text-white/70">
                <span>Workshop Labor & 2K Paintwork:</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{estimate.local.labor_cost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-t border-white/15 font-bold text-emerald-400">
                <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Outlay:'}</span>
                <span className="font-mono tabular-nums text-sm">
                  ₹{estimate.local.total_cost.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Scope description */}
            <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10 text-[11px] text-white/60 leading-relaxed">
              <strong className="block text-white font-semibold mb-1">
                {isUndamaged ? 'Inspection Protocol:' : 'Workshop Scope:'}
              </strong>
              {estimate.local.repair_scope}
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Disclaimer & Assumptions Card */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 text-xs text-white/60 space-y-2">
        <div className="flex items-center gap-2 text-white font-semibold">
          <Info className="w-4 h-4 text-cobalt-400 shrink-0" />
          <span>Pricing Methodology & Academic Estimation Basis</span>
        </div>
        <p className="text-[11px] leading-relaxed text-white/50">
          {estimate.estimate_disclaimer ||
            'All repair figures are algorithmic baseline estimates derived from configurable industry assumptions for comparative academic evaluation. They do not constitute binding commercial quotations, formal insurance claim adjustments, or physical component defect certifications.'}
        </p>
      </div>
    </div>
  );
};
