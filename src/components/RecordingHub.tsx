import React from 'react';
import { Disc, AlertTriangle, Lock } from 'lucide-react';
import { LeadContactState } from '../types';

interface RecordingHubProps {
  isRecording: boolean;
  recordingSecondsLeft: number;
  onStartRecording: () => void;
  isConnected: boolean;
  leadContact: LeadContactState;
}

export const RecordingHub: React.FC<RecordingHubProps> = ({
  isRecording,
  recordingSecondsLeft,
  onStartRecording,
  isConnected,
  leadContact,
}) => {
  const TOTAL_RECORDING_SEC = 15;
  const progressPercent = ((TOTAL_RECORDING_SEC - recordingSecondsLeft) / TOTAL_RECORDING_SEC) * 100;

  const isLocked = leadContact === 'poor';

  return (
    <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-8 flex flex-col items-center justify-center">
      
      {/* Central Pill Recording Hub Container */}
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-lg text-center transition-all">
        
        <div className="flex flex-col items-center gap-4">
          
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              15-Second Telemetry Capture
            </span>
          </div>

          {/* Poor Contact Warning Banner Interlock */}
          {isLocked && !isRecording && (
            <div className="w-full bg-amber-50 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 p-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2.5 shadow-sm">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Recording Locked: Poor skin/lead contact detected. Please re-adjust chest pads before recording.</span>
            </div>
          )}

          {/* Large Pill-Shaped Primary Action Button */}
          {!isRecording ? (
            <div className="relative group">
              <button
                disabled={isLocked || !isConnected}
                onClick={onStartRecording}
                className={`group relative inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full text-base font-extrabold text-white transition-all transform shadow-xl ${
                  isLocked || !isConnected
                    ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed shadow-none border border-slate-200 dark:border-slate-700'
                    : 'bg-gradient-to-r from-red-600 via-rose-600 to-red-500 hover:from-red-700 hover:to-rose-700 hover:scale-[1.02] active:scale-[0.98] shadow-red-500/25'
                }`}
              >
                {isLocked ? (
                  <Lock className="w-5 h-5 text-amber-500" />
                ) : (
                  <span className="relative flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-white" />
                  </span>
                )}
                <span>
                  {isLocked ? 'Recording Interlocked (Poor Lead Contact)' : 'Record 15-Second Clip'}
                </span>
              </button>

              {/* Hover Tooltip when locked */}
              {isLocked && (
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] font-bold py-1 px-3 rounded-lg pointer-events-none whitespace-nowrap shadow-lg">
                  Lead Placement Check Failed — Re-adjust Pads
                </div>
              )}
            </div>
          ) : (
            /* Active Recording State with Progress Ring */
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="relative w-28 h-28 flex items-center justify-center">
                {/* SVG Circular Progress Ring */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-slate-100 dark:text-slate-800"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-red-500 transition-all duration-1000 ease-linear"
                    fill="transparent"
                    strokeDasharray={264}
                    strokeDashoffset={264 - (264 * progressPercent) / 100}
                    strokeLinecap="round"
                  />
                </svg>

                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                    {recordingSecondsLeft}s
                  </span>
                  <span className="text-[10px] font-semibold text-red-500 uppercase tracking-wide">
                    Live
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 px-4 py-1.5 rounded-full border border-red-200 dark:border-red-900/50 animate-pulse">
                <Disc className="w-4 h-4 animate-spin text-red-500" />
                <span>Recording High-Fidelity Audio & ECG...</span>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            Captures 7,500 data points across acoustic and electrical sensor channels for instant cloud AI diagnostic analysis.
          </p>

        </div>

      </div>

    </section>
  );
};

