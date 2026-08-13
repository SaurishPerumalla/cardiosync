import React from 'react';
import { Heart, Signal, Volume2, Droplets, Zap } from 'lucide-react';
import { BleConnectionState, DeviceStatus } from '../types';

interface LiveMetricsProps {
  bpm: number;
  bleState: BleConnectionState;
  deviceStatus: DeviceStatus;
  spo2: number;
  isSpo2Error?: boolean;
}

export const LiveMetrics: React.FC<LiveMetricsProps> = ({
  bpm,
  bleState,
  deviceStatus,
  spo2,
  isSpo2Error,
}) => {
  const isConnected = bleState === 'connected';

  // Format RSSI descriptor
  const rssi = isConnected ? deviceStatus.rssiDbm : 0;
  const signalQuality = !isConnected
    ? 'Offline'
    : rssi >= -65
    ? `Excellent (${rssi} dBm)`
    : rssi >= -80
    ? `Good (${rssi} dBm)`
    : `Weak (${rssi} dBm)`;

  return (
    <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* 1. BPM Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-all duration-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Heart Rate
            </span>
            <div className="p-2.5 rounded-xl bg-red-100 dark:bg-red-950/80 text-red-600 dark:text-red-400">
              <Heart
                className={`w-6 h-6 ${
                  isConnected ? 'animate-bounce text-red-600 fill-red-600 dark:text-red-400 dark:fill-red-400' : 'text-slate-400'
                }`}
                style={{
                  animationDuration: isConnected ? `${60 / bpm}s` : '1s',
                }}
              />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-5xl font-black tracking-tight text-slate-950 dark:text-white font-mono">
              {isConnected ? bpm : '--'}
            </span>
            <span className="text-base font-extrabold text-slate-600 dark:text-slate-300">
              BPM
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-emerald-700 dark:text-emerald-300 font-extrabold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {isConnected ? 'Normal Sinus Pace' : 'Sensor Disconnected'}
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-bold">
              60-100 Normal
            </span>
          </div>
        </div>

        {/* 2. Signal Strength Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-all duration-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Signal Strength
            </span>
            <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400">
              <Signal className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
              {signalQuality}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-1.5">
            {[1, 2, 3, 4].map((bar) => (
              <div
                key={bar}
                className={`h-2.5 flex-1 rounded-full transition-colors ${
                  !isConnected
                    ? 'bg-slate-200 dark:bg-slate-800'
                    : bar <= 3
                    ? 'bg-blue-600 dark:bg-blue-400'
                    : 'bg-blue-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 3. SpO2 Oxygen Saturation */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-all duration-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Blood Oxygen (SpO2)
            </span>
            <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-400">
              <Droplets className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            {!isConnected ? (
              <span className="text-5xl font-black tracking-tight text-slate-950 dark:text-white font-mono">
                --
              </span>
            ) : !isSpo2Error && !isNaN(spo2) && spo2 >= 80 && spo2 <= 100 ? (
              <>
                <span className="text-5xl font-black tracking-tight text-slate-950 dark:text-white font-mono">
                  {spo2}%
                </span>
                <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800">
                  Healthy
                </span>
              </>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xl font-black tracking-tight text-amber-600 dark:text-amber-400">
                  Searching...
                </span>
                <span className="w-fit text-xs font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800">
                  Place Finger on Sensor
                </span>
              </div>
            )}
          </div>

          <div className="mt-3 text-xs font-bold text-slate-500 dark:text-slate-400">
            {!isConnected
              ? 'Sensor Disconnected'
              : !isSpo2Error && !isNaN(spo2) && spo2 >= 80 && spo2 <= 100
              ? 'Optoelectronic Pulse Oximeter'
              : 'PPG Sensor Awaiting Finger Placement'}
          </div>
        </div>

        {/* 4. Acoustic Audio Stream Clarity */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-all duration-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Acoustic Audio
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-400">
              <Volume2 className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
              {isConnected ? 'S1/S2 High Clarity' : 'Muted'}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> 24 kHz / 16-bit
            </span>
            <span>PCM Telemetry</span>
          </div>
        </div>

      </div>
    </section>
  );
};

