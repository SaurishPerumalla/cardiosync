import React from 'react';
import { ShieldCheck, AlertTriangle, Radio, RefreshCw, Zap } from 'lucide-react';
import { LeadContactState } from '../types';

interface LeadPlacementCheckProps {
  leadContact: LeadContactState;
  onToggleContact: () => void;
  isConnected: boolean;
}

export const LeadPlacementCheck: React.FC<LeadPlacementCheckProps> = ({
  leadContact,
  onToggleContact,
  isConnected,
}) => {
  const isGood = leadContact === 'good';

  return (
    <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-6">
      <div
        className={`rounded-2xl border p-4 transition-all duration-300 shadow-sm ${
          !isConnected
            ? 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-800 opacity-75'
            : isGood
            ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-100'
            : 'bg-amber-50/95 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700/90 text-amber-950 dark:text-amber-100'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          
          {/* Main Status Indicator */}
          <div className="flex items-center gap-3.5">
            <div
              className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${
                !isConnected
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  : isGood
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-amber-500 text-white shadow-md shadow-amber-500/20 animate-bounce'
              }`}
            >
              {!isConnected ? (
                <Radio className="w-6 h-6" />
              ) : isGood ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <AlertTriangle className="w-6 h-6" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Lead Placement Check
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    !isConnected
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      : isGood
                      ? 'bg-emerald-200/80 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-200/80 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {!isConnected ? 'Hardware Offline' : isGood ? 'Impedance 12 kΩ (Optimal)' : 'High Impedance Warning (>120 kΩ)'}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-extrabold mt-0.5 leading-snug">
                {!isConnected
                  ? 'Connect ESP32-S3 Bluetooth sensor to perform lead impedance check.'
                  : isGood
                  ? 'Chest Contact Confirmed — Signal Clear'
                  : 'Weak Skin/Lead Contact. Please re-adjust chest pads/stethoscope diaphragm.'}
              </h3>
            </div>
          </div>

          {/* Quick Toggle Simulation Control Button */}
          {isConnected && (
            <div className="shrink-0 w-full sm:w-auto flex justify-end">
              <button
                onClick={onToggleContact}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all shadow-sm ${
                  isGood
                    ? 'bg-amber-600 hover:bg-amber-700 text-white border border-amber-500'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500'
                }`}
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {isGood ? 'Simulate Poor Contact' : 'Simulate Clean Signal'}
                </span>
              </button>
            </div>
          )}

        </div>
      </div>
    </section>
  );
};
