import React from 'react';
import { Bluetooth, Cpu, Activity, AlertTriangle, ShieldCheck, ArrowRight, ExternalLink, X } from 'lucide-react';

interface ConnectPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectBluetooth: () => void;
  onStartSimulator: () => void;
  isScanning?: boolean;
  errorMessage?: string | null;
}

export const ConnectPromptModal: React.FC<ConnectPromptModalProps> = ({
  isOpen,
  onClose,
  onConnectBluetooth,
  onStartSimulator,
  isScanning = false,
  errorMessage = null,
}) => {
  if (!isOpen) return null;

  const isBluetoothSupported = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleBluetoothClick = () => {
    if (isInIframe) {
      window.open(window.location.href, '_blank');
    }
    onConnectBluetooth();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
        
        {/* Subtle decorative background gradient accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 dark:bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-200/80 dark:border-blue-800">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              <span>CardioSync Hardware Setup</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Connect Bluetooth Device?
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select your telemetry data source to begin real-time ECG & acoustic heart monitoring.
            </p>
          </div>
          <button
            onClick={onStartSimulator}
            title="Close and default to simulator"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error message banner if BLE connection failed */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 flex flex-col gap-2">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-red-800 dark:text-red-300">Bluetooth Connection Notice</p>
                <p className="text-red-600 dark:text-red-400 mt-0.5">{errorMessage}</p>
              </div>
            </div>
            {isInIframe && (
              <button
                onClick={() => window.open(window.location.href, '_blank')}
                className="mt-1 w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open App in New Tab to Pair Bluetooth</span>
              </button>
            )}
          </div>
        )}

        {!isBluetoothSupported && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-amber-800 dark:text-amber-300">Web Bluetooth Not Detected</p>
              <p className="text-amber-700 dark:text-amber-400 mt-0.5">
                Your browser environment does not support Web Bluetooth. The built-in simulator is recommended.
              </p>
            </div>
          </div>
        )}

        {/* Two Primary Options */}
        <div className="grid grid-cols-1 gap-4">
          
          {/* Option 1: Physical Web Bluetooth Device */}
          <button
            onClick={handleBluetoothClick}
            disabled={isScanning}
            className={`group text-left p-5 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-4 ${
              isScanning
                ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-300 dark:border-blue-700 cursor-wait'
                : 'bg-white dark:bg-slate-800/90 hover:bg-blue-50/80 dark:hover:bg-blue-950/50 border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600 shadow-sm hover:shadow-md'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
                  <Bluetooth className={`w-5 h-5 ${isScanning ? 'animate-spin' : ''}`} />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Yes, Connect Bluetooth Device
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 pl-1">
                Pair directly with the physical CardioSync ESP32-S3 Acoustic-ECG Stethoscope hardware over Web Bluetooth.
              </p>
              {isInIframe && (
                <div className="flex items-center gap-1.5 pl-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Opens app in a new tab to enable Web Bluetooth permissions</span>
                </div>
              )}
              <div className="flex items-center gap-2 pt-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Service UUID: 19b10000 • 24kHz PCM Audio Stream</span>
              </div>
            </div>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 group-hover:bg-blue-600 group-hover:text-white text-slate-500 transition-colors shrink-0 mt-1">
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>

          {/* Option 2: Simulated Device */}
          <button
            onClick={onStartSimulator}
            disabled={isScanning}
            className="group text-left p-5 rounded-2xl bg-white dark:bg-slate-800/90 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 shadow-sm hover:shadow-md transition-all duration-200 flex items-start justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-500/20">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  No, Start Simulated Device
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 pl-1">
                Run full diagnostic testing and synthetic ECG & PCG acoustic waveform streaming without physical hardware.
              </p>
              <div className="flex items-center gap-2 pt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Includes Sinus Rhythm, Murmurs & Arrhythmia Patterns</span>
              </div>
            </div>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 group-hover:bg-emerald-600 group-hover:text-white text-slate-500 transition-colors shrink-0 mt-1">
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>

        </div>

        {/* Quick Footer Action */}
        <div className="pt-2 text-center text-xs text-slate-400">
          You can switch between physical Bluetooth and simulated mode anytime in Settings.
        </div>

      </div>
    </div>
  );
};
