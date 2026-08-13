import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  BrainCircuit, 
  ShieldCheck, 
  FileText, 
  ChevronRight,
  Send,
  PhoneCall,
  UserCheck,
  X,
  BellRing
} from 'lucide-react';
import { DiagnosticResult, PatientInfo } from '../types';

interface AiDiagnosticsProps {
  result: DiagnosticResult | null;
  isAnalyzing: boolean;
  onOpenReport: () => void;
  patient: PatientInfo;
}

export const AiDiagnostics: React.FC<AiDiagnosticsProps> = ({
  result,
  isAnalyzing,
  onOpenReport,
  patient,
}) => {
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notificationSent, setNotificationSent] = useState(false);

  const handleSendNotification = () => {
    setNotificationSent(true);
    setTimeout(() => {
      setShowNotificationModal(false);
      setNotificationSent(false);
    }, 2500);
  };

  if (isAnalyzing) {
    return (
      <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-8">
        <div className="rounded-2xl bg-gradient-to-r from-blue-900 to-indigo-950 border border-blue-800 p-8 shadow-2xl text-white text-center flex flex-col items-center justify-center gap-4">
          <div className="relative">
            <BrainCircuit className="w-12 h-12 text-blue-400 animate-pulse" />
            <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-cyan-400 rounded-full animate-ping" />
          </div>
          <h3 className="text-xl font-black tracking-wide">Analyzing Heart Metrics with Gemini AI...</h3>
          <p className="text-sm font-medium text-blue-200 max-w-md">
            Processing 15-second acoustic & ECG telemetry vector buffers via CardioSync Neural Pipeline.
          </p>
          <div className="w-48 h-2 bg-blue-950 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-cyan-400 animate-pulse w-3/4 rounded-full" />
          </div>
        </div>
      </section>
    );
  }

  if (!result) return null;

  const isGreen = result.badgeType === 'green';
  const isYellow = result.badgeType === 'yellow';

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-8"
    >
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-blue-500/30 dark:border-blue-500/30 p-6 sm:p-8 shadow-xl relative overflow-hidden">
        
        {/* Subtle Background Accent Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl -z-10" />

        {/* Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/50">
              <Sparkles className="w-7 h-7 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Cloud AI Assessment Complete
                </h3>
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-300 dark:border-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Verified
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                Multi-channel Acoustic & PQRST Neural Classification • {result.timestamp}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Notify Family / Doctor Button */}
            <button
              onClick={() => setShowNotificationModal(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-amber-600/20 transition-all flex items-center gap-2 border border-amber-500"
            >
              <BellRing className="w-4 h-4 text-amber-200 animate-bounce" />
              <span>Notify Family / Doctor</span>
            </button>

            {/* Generate PDF Button */}
            <button
              onClick={onOpenReport}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 border border-blue-500"
            >
              <FileText className="w-4 h-4" />
              <span>Generate PDF Report</span>
              <ChevronRight className="w-4 h-4" />
            </button>

          </div>

        </div>

        {/* Diagnostic Result Badge & Metrics Grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Finding Badge */}
          <div className="lg:col-span-1 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Primary Classification
              </span>
              
              <div className="mt-3">
                {isGreen && (
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-200 border border-emerald-400 dark:border-emerald-800 font-extrabold text-base shadow-sm">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    <span>{result.badgeText}</span>
                  </div>
                )}

                {isYellow && (
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/90 text-amber-950 dark:text-amber-100 border border-amber-400 dark:border-amber-700 font-extrabold text-base shadow-sm">
                    <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                    <span>{result.badgeText}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs sm:text-sm">
              <span className="text-slate-600 dark:text-slate-300 font-bold">Model Confidence:</span>
              <span className="font-black text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-sm">
                {result.confidenceScore}%
              </span>
            </div>
          </div>

          {/* Detailed Recommendation Notes & Rhythm Breakdown Block */}
          <div className="lg:col-span-2 p-5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex flex-col justify-between space-y-4">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-950 dark:text-blue-300 flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Gemini Rhythm Breakdown
              </h4>
              <p className="mt-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium bg-white/70 dark:bg-slate-900/60 p-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                {result.rhythmAnalysis || 'PQRST complex and S1/S2 acoustic phonocardiogram signals analyzed.'}
              </p>

              <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-950 dark:text-blue-300 flex items-center gap-2 mt-4">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Doctor Recommendation Notes
              </h4>
              <p className="mt-2 text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-semibold">
                "{result.recommendationNotes}"
              </p>
            </div>

            <div className="pt-4 border-t border-blue-200 dark:border-blue-900/60 grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
              <div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">PR Interval</div>
                <div className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{result.prIntervalMs} ms</div>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">QTc Interval</div>
                <div className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{result.qtIntervalMs} ms</div>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">S1/S2 Acoustic</div>
                <div className="font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">{result.s1s2Clarity}</div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Notify Family / Doctor Alert Dispatch Modal */}
      <AnimatePresence>
        {showNotificationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative"
            >
              <button
                onClick={() => setShowNotificationModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>

              {!notificationSent ? (
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
                    <Send className="w-6 h-6" />
                  </div>

                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Notify Caregiver & Physician
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2">
                    Send an automated telemetry digest and PDF report summary to saved contacts for <strong>{patient.name}</strong>.
                  </p>

                  <div className="mt-5 space-y-3 bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-blue-500" /> Family Contact:
                      </span>
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {patient.emergencyContactName || 'Mark Jenkins (Son)'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <PhoneCall className="w-4 h-4 text-emerald-500" /> SMS / Alert:
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {patient.emergencyContactPhone || '+1 (555) 019-2831'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                      <span className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <PhoneCall className="w-4 h-4 text-purple-500" /> Primary Doctor:
                      </span>
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {patient.primaryPhysician || 'Dr. Sarah Jenkins, MD'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex gap-3">
                    <button
                      onClick={() => setShowNotificationModal(false)}
                      className="flex-1 py-3 px-4 rounded-xl text-xs font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSendNotification}
                      className="flex-1 py-3 px-4 rounded-xl text-xs font-extrabold bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Alert Now</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Alert Dispatched!
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                    SMS digest & PDF report sent to {patient.emergencyContactName || 'Mark (Son)'} and {patient.primaryPhysician || 'Dr. Sarah Jenkins'}.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.section>
  );
};

