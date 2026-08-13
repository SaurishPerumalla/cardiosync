import React from 'react';
import { 
  Activity, 
  Bluetooth, 
  BluetoothConnected, 
  BluetoothSearching, 
  Battery, 
  Moon, 
  Sun, 
  Cpu, 
  Sliders
} from 'lucide-react';
import { BleConnectionState, DeviceStatus } from '../types';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  bleState: BleConnectionState;
  onConnectClick: () => void;
  deviceStatus: DeviceStatus;
  onOpenSettings: () => void;
  isSimulator?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleDarkMode,
  bleState,
  onConnectClick,
  deviceStatus,
  onOpenSettings,
  isSimulator = false,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full backdrop-blur-md bg-white/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 py-3.5 transition-colors duration-200 shadow-sm">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Brand Logo & Hardware Badge */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Activity className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Cardio<span className="text-blue-600 dark:text-blue-400">Sync</span>
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
                <Cpu className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                ESP32-S3 BLE
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acoustic & ECG Real-Time Telemetry Suite
            </p>
          </div>
        </div>

        {/* Right Action Controls: Dark Mode Toggle, Settings, BLE Status Module */}
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end">
          
          {/* Settings / Simulator Config Button */}
          <button
            onClick={onOpenSettings}
            title="Configure ESP32 BLE Hardware Simulation"
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* Dark Mode Toggle */}
          <button
            onClick={onToggleDarkMode}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {/* Bluetooth Status Module */}
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 p-1.5 pl-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
            
            {bleState === 'reconnecting' && (
              <div className="flex items-center gap-2 py-1 px-3 bg-amber-50 dark:bg-amber-950/80 rounded-xl border border-amber-300 dark:border-amber-800">
                <BluetoothSearching className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin" />
                <span className="text-xs font-extrabold text-amber-700 dark:text-amber-300 animate-pulse">
                  Reconnecting...
                </span>
              </div>
            )}

            {bleState === 'disconnected' && (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60">
                  <Bluetooth className="w-4 h-4 text-red-500" />
                  <span>Disconnected</span>
                </div>
                <button
                  onClick={onConnectClick}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                >
                  <Bluetooth className="w-3.5 h-3.5" />
                  Manual Reconnect
                </button>
              </div>
            )}

            {bleState === 'error' && (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60">
                  <Bluetooth className="w-4 h-4 text-red-500" />
                  <span>Connection Failed</span>
                </div>
                <button
                  onClick={onConnectClick}
                  className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                >
                  <Bluetooth className="w-3.5 h-3.5" />
                  Manual Reconnect
                </button>
              </div>
            )}

            {bleState === 'scanning' && (
              <div className="flex items-center gap-2 py-0.5 px-2">
                <BluetoothSearching className="w-4 h-4 text-blue-500 animate-spin" />
                <span className="text-xs font-medium text-blue-600 dark:text-blue-400 animate-pulse">
                  Scanning BLE...
                </span>
              </div>
            )}

            {bleState === 'connected' && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    {isSimulator ? (
                      <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <BluetoothConnected className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  </div>
                  <div className="text-left hidden sm:block">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isSimulator ? 'Simulated Node' : 'Connected'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {isSimulator ? 'Demo Stream' : 'ESP32-S3 Node'}
                    </div>
                  </div>
                </div>

                {/* Simulated Hardware Battery Indicator */}
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <Battery className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {deviceStatus.batteryLevel}%
                  </span>
                </div>

                <button
                  onClick={onConnectClick}
                  title={isSimulator ? "Switch or Connect Bluetooth" : "Disconnect Bluetooth"}
                  className="px-2.5 py-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
                >
                  {isSimulator ? 'Connect Real BLE' : 'Disconnect'}
                </button>
              </div>
            )}

          </div>

        </div>

      </div>
    </header>
  );
};
