import React from 'react';
import { X, Sliders, Battery, Signal, Heart, User, Bluetooth, AlertTriangle, ShieldCheck } from 'lucide-react';
import { DeviceStatus, PatientInfo, HeartRatePattern, LeadContactState } from '../types';

interface BlesimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceStatus: DeviceStatus;
  onUpdateDeviceStatus: (updated: Partial<DeviceStatus>) => void;
  patient: PatientInfo;
  onUpdatePatient: (updated: Partial<PatientInfo>) => void;
  onTestWebBluetooth: () => void;
}

export const BlesimulatorModal: React.FC<BlesimulatorModalProps> = ({
  isOpen,
  onClose,
  deviceStatus,
  onUpdateDeviceStatus,
  patient,
  onUpdatePatient,
  onTestWebBluetooth,
}) => {
  if (!isOpen) return null;

  const isGoodContact = deviceStatus.leadContact === 'good';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                ESP32-S3 & Patient Configuration
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust simulated hardware BLE sensor stream parameters
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lead Contact Quality Simulation Section */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              {isGoodContact ? (
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              )}
              Lead Contact Placement Quality
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                isGoodContact
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
              }`}
            >
              {isGoodContact ? '12 kΩ (Signal Clear)' : 'High Impedance Noise (>120 kΩ)'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-extrabold">
            <button
              onClick={() => onUpdateDeviceStatus({ leadContact: 'good' })}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                isGoodContact
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Clean Signal</span>
            </button>

            <button
              onClick={() => onUpdateDeviceStatus({ leadContact: 'poor' })}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                !isGoodContact
                  ? 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-500/20'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Simulate Poor Contact</span>
            </button>
          </div>
        </div>

        {/* Real Web Bluetooth API Trigger */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-900/60 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900 dark:text-blue-300">
              <Bluetooth className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Browser Web Bluetooth API</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              Connect directly to a physical ESP32-S3 heart monitor device if available.
            </p>
          </div>
          <button
            onClick={onTestWebBluetooth}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm whitespace-nowrap transition-colors"
          >
            Pair Real BLE
          </button>
        </div>

        {/* Heart Rate Pattern Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-red-500" /> Simulated Rhythm Condition
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            {[
              { id: 'normal', label: 'Normal Sinus Rhythm (70 BPM)' },
              { id: 'murmur', label: 'Systolic Murmur (S1/S2 Flutter)' },
              { id: 'bradycardia', label: 'Sinus Bradycardia (52 BPM)' },
              { id: 'tachycardia', label: 'Sinus Tachycardia (118 BPM)' },
              { id: 'arrhythmia', label: 'Ectopic Pacemaker Arrhythmia' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => onUpdateDeviceStatus({ currentPattern: item.id as HeartRatePattern })}
                className={`p-3 rounded-xl border text-left transition-all ${
                  deviceStatus.currentPattern === item.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hardware Sliders: Battery & RSSI */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Battery className="w-3.5 h-3.5 text-emerald-500" /> Battery Level
              </span>
              <span className="text-slate-900 dark:text-white font-bold">{deviceStatus.batteryLevel}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={deviceStatus.batteryLevel}
              onChange={(e) => onUpdateDeviceStatus({ batteryLevel: Number(e.target.value) })}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Signal className="w-3.5 h-3.5 text-blue-500" /> Signal RSSI
              </span>
              <span className="text-slate-900 dark:text-white font-bold">{deviceStatus.rssiDbm} dBm</span>
            </div>
            <input
              type="range"
              min="-100"
              max="-40"
              value={deviceStatus.rssiDbm}
              onChange={(e) => onUpdateDeviceStatus({ rssiDbm: Number(e.target.value) })}
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Patient Profile Fields */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-indigo-500" /> Patient Info for PDF Reports
          </label>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-400">Patient Name</span>
              <input
                type="text"
                value={patient.name}
                onChange={(e) => onUpdatePatient({ name: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold"
              />
            </div>
            <div>
              <span className="text-slate-400">Patient ID</span>
              <input
                type="text"
                value={patient.id}
                onChange={(e) => onUpdatePatient({ id: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Save/Close Button */}
        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-colors"
          >
            Apply Configurations
          </button>
        </div>

      </div>
    </div>
  );
};

