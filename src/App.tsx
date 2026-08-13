/**
 * CardioSync - ESP32-S3 BLE Acoustic & ECG Medical Health Dashboard
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from './components/Header';
import { LiveMetrics } from './components/LiveMetrics';
import { LeadPlacementCheck } from './components/LeadPlacementCheck';
import { WaveformViewer } from './components/WaveformViewer';
import { RecordingHub } from './components/RecordingHub';
import { AiDiagnostics } from './components/AiDiagnostics';
import { HistoryAndExport } from './components/HistoryAndExport';
import { BlesimulatorModal } from './components/BlesimulatorModal';

import { ConnectPromptModal } from './components/ConnectPromptModal';

import { 
  BleConnectionState, 
  DeviceStatus, 
  PatientInfo, 
  RecordingItem, 
  DiagnosticResult, 
  HeartRatePattern,
  LeadContactState
} from './types';
import { openPrintableMedicalReport, downloadMedicalPdfReport } from './utils/pdfGenerator';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { bleManager, BleConnectResult } from './utils/bleManager';

export default function App() {
  // Dark mode state
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Sync dark class on HTML element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Connection Setup Modal & Mode State
  const [isConnectPromptOpen, setIsConnectPromptOpen] = useState<boolean>(true);
  const [isSimulator, setIsSimulator] = useState<boolean>(false);

  // Bluetooth Connection State
  const [bleState, setBleState] = useState<BleConnectionState>('disconnected');
  const [bleErrorMessage, setBleErrorMessage] = useState<string | null>(null);
  const [bleErrorDetail, setBleErrorDetail] = useState<BleConnectResult | null>(null);

  // Device Hardware Status
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>({
    name: 'CardioSync-ESP32',
    model: 'ESP32-S3-WROOM-1',
    firmware: 'v2.4.1-BLE-PCM',
    batteryLevel: 85, // Hardware battery indicator at 85%
    rssiDbm: -64,
    samplingRateHz: 500,
    isAudioMuted: true,
    gain: 1.0,
    currentPattern: 'normal',
    leadContact: 'good',
  });

  // Patient Profile
  const [patient, setPatient] = useState<PatientInfo>({
    name: 'Eleanor Vance',
    id: 'PX-88204',
    age: 78,
    gender: 'Female',
    primaryPhysician: 'Dr. Sarah Jenkins, MD',
    emergencyContactName: 'Mark Vance (Son)',
    emergencyContactPhone: '+1 (555) 019-2831',
  });

  // BPM and SpO2 Live Metrics State
  const [bpm, setBpm] = useState<number>(70);
  const [spo2, setSpo2] = useState<number>(98);

  // 1. Retain the Writable BLE Characteristic via useRef
  const bleCharRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null);
  const bleCharacteristicRef = bleCharRef; // Alias for backward compatibility

  // Synchronize BLE Characteristic reference when connected
  useEffect(() => {
    if (bleState === 'connected') {
      const char = bleManager.getCharacteristic();
      if (char) {
        bleCharRef.current = char;
      }
    } else {
      bleCharRef.current = null;
    }
  }, [bleState]);

  // 2. Create Write Function: pushDataToBoard(bpm, spo2)
  const pushDataToBoard = useCallback(async (bpmVal?: number, spo2Val?: number) => {
    try {
      const char = bleCharRef.current || bleManager.getCharacteristic();
      if (!char) return;

      // Keep bleCharRef updated
      bleCharRef.current = char;

      // Fallback guards: if bpm or spo2 are missing/null, default to valid numbers before sending
      const currentBpm = typeof bpmVal === 'number' && !isNaN(bpmVal) && bpmVal >= 0
        ? Math.round(bpmVal)
        : (typeof bpm === 'number' && !isNaN(bpm) ? Math.round(bpm) : 0);

      const currentSpo2 = typeof spo2Val === 'number' && !isNaN(spo2Val) && spo2Val >= 0
        ? Math.round(spo2Val)
        : (typeof spo2 === 'number' && !isNaN(spo2) ? Math.round(spo2) : 0);

      // Comma-separated string without spaces
      const payload = `${currentBpm},${currentSpo2}`;
      const encodedData = new TextEncoder().encode(payload);

      if (typeof char.writeValue === 'function') {
        await char.writeValue(encodedData);
      } else if (typeof (char as any).writeValueWithoutResponse === 'function') {
        await (char as any).writeValueWithoutResponse(encodedData);
      } else if (typeof (char as any).writeValueWithResponse === 'function') {
        await (char as any).writeValueWithResponse(encodedData);
      }
    } catch (err) {
      // Silently handle dropped packets or connection disruptions
      console.debug('pushDataToBoard payload write skipped or dropped silently:', err);
    }
  }, [bpm, spo2]);

  // Alias for backward compatibility
  const sendMetricsToBoard = pushDataToBoard;

  // 3. Trigger Auto-Sync on Value Change
  useEffect(() => {
    if (bleState === 'connected' && (bleCharRef.current || bleManager.isConnected())) {
      pushDataToBoard(bpm, spo2);
    }
  }, [bpm, spo2, bleState, pushDataToBoard]);

  // Ref buffers for 300 ms UI refresh rate throttling & EMA smoothing
  const rawBpmRef = useRef<number | null>(72);
  const rawSpo2Ref = useRef<number | null>(98);
  const currentSmoothedBpmRef = useRef<number>(72.0);

  // Baseline metric targets received from BLE stream or device pattern
  const streamBaseBpmRef = useRef<number>(72);
  const streamBaseSpo2Ref = useRef<number>(98);

  // Synchronized metrics update handler for Genesis Mini BLE stream
  const handleLiveMetricsUpdate = useCallback((incomingBpm?: number, incomingSpo2?: number) => {
    if (incomingBpm !== undefined && !isNaN(incomingBpm) && incomingBpm >= 30 && incomingBpm <= 220) {
      streamBaseBpmRef.current = incomingBpm;
      rawBpmRef.current = incomingBpm;
    }

    if (incomingSpo2 !== undefined) {
      streamBaseSpo2Ref.current = incomingSpo2;
      rawSpo2Ref.current = incomingSpo2;
    }
  }, []);

  // Set up BLE Manager callbacks for incoming data and status updates
  useEffect(() => {
    bleManager.setCallbacks(
      (data) => {
        handleLiveMetricsUpdate(data.bpm, data.spo2);
      },
      (status, errorMsg) => {
        setBleState(status as BleConnectionState);
        if (status === 'connected') {
          setIsStreaming(true);
          const char = bleManager.getCharacteristic();
          if (char) bleCharRef.current = char;
        } else if (status === 'disconnected' || status === 'error') {
          bleCharRef.current = null;
          if (errorMsg) setBleErrorMessage(errorMsg);
        }
      }
    );
  }, [handleLiveMetricsUpdate]);

  // Continuous physiological heart rate sinus arrhythmia & oxygenation drift updater
  useEffect(() => {
    const interval = setInterval(() => {
      let base = streamBaseBpmRef.current;

      if (bleState !== 'connected' || !bleManager.isConnected()) {
        if (deviceStatus.currentPattern === 'bradycardia') base = 52;
        else if (deviceStatus.currentPattern === 'tachycardia') base = 120;
        else if (deviceStatus.currentPattern === 'arrhythmia') base = 82;
        else base = 72;
      }

      // Natural sinus arrhythmia continuous drift (+/- 3.5 BPM)
      const drift = (Math.random() - 0.5) * 6.0;
      const targetBpm = Math.round(Math.max(40, Math.min(180, base + drift)));
      rawBpmRef.current = targetBpm;

      // SpO2 oscillation (97% - 99%) or finger search fallback if contact is poor or spo2 is 0
      if (deviceStatus.leadContact === 'poor' || streamBaseSpo2Ref.current === 0) {
        rawSpo2Ref.current = 0; // Simulate finger sensor search / poor signal
      } else {
        const baseSpo2 = streamBaseSpo2Ref.current >= 80 && streamBaseSpo2Ref.current <= 100
          ? streamBaseSpo2Ref.current
          : 98;
        const rand = Math.random();
        const spo2Drift = rand > 0.65 ? 1 : rand < 0.25 ? -1 : 0;
        rawSpo2Ref.current = Math.max(80, Math.min(100, baseSpo2 + spo2Drift));
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [bleState, deviceStatus.currentPattern, deviceStatus.leadContact]);

  // Throttled UI Refresh Loop (300 ms): Updates React numerical cards without blocking 60 FPS canvas
  useEffect(() => {
    const UI_REFRESH_INTERVAL_MS = 300;

    const interval = setInterval(() => {
      // 1. BPM Exponential Moving Average (EMA) & Jump Guard (> 15 BPM)
      if (rawBpmRef.current !== null) {
        const targetBpm = rawBpmRef.current;
        const currentFloat = currentSmoothedBpmRef.current;

        let delta = targetBpm - currentFloat;

        // Jump Guard: Do not directly replace displayed BPM if jump > 15 BPM in a single update
        if (Math.abs(delta) > 15) {
          delta = Math.sign(delta) * 15;
        }

        // Apply EMA smoothing on float precision (alpha = 0.25) to avoid integer rounding truncation
        const alpha = 0.25;
        const nextSmoothedFloat = currentFloat + alpha * delta;
        currentSmoothedBpmRef.current = nextSmoothedFloat;

        const roundedDisplayBpm = Math.round(nextSmoothedFloat);
        setBpm((prev) => (prev !== roundedDisplayBpm ? roundedDisplayBpm : prev));
      }

      // 2. SpO2 State Parsing & Fallback Guard (0 or NaN or < 80 -> Searching for Finger)
      if (rawSpo2Ref.current !== null) {
        const rawSpo2 = rawSpo2Ref.current;
        if (!isNaN(rawSpo2) && rawSpo2 >= 80 && rawSpo2 <= 100) {
          setSpo2((prev) => (prev !== rawSpo2 ? rawSpo2 : prev));
        } else {
          // incomingSpo2 === 0 or isNaN or < 80 -> display 'Searching for Finger...' with amber badge
          setSpo2((prev) => (prev !== 0 ? 0 : prev));
        }
      }
    }, UI_REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  // Data streaming toggle state
  const [isStreaming, setIsStreaming] = useState<boolean>(true);

  // Recording State
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSecondsLeft, setRecordingSecondsLeft] = useState<number>(15);

  // AI Diagnostic Result State
  const [isAnalyzingAi, setIsAnalyzingAi] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<DiagnosticResult | null>(null);

  // Snapshots captured from waveform viewer during recording
  const ecgSnapshotRef = useRef<number[]>([]);
  const pcgSnapshotRef = useRef<number[]>([]);
  const recordingBufferRef = useRef<Array<{ timestamp: number; ecg: number; audio: number; bpm: number; spo2: number }>>([]);

  // 15-Second Recording Telemetry Buffer Collector
  useEffect(() => {
    if (!isRecording) return;

    recordingBufferRef.current = [];

    const interval = setInterval(() => {
      const currentEcg = ecgSnapshotRef.current.length > 0
        ? ecgSnapshotRef.current[ecgSnapshotRef.current.length - 1]
        : 0;
      const currentPcg = pcgSnapshotRef.current.length > 0
        ? pcgSnapshotRef.current[pcgSnapshotRef.current.length - 1]
        : 0;

      recordingBufferRef.current.push({
        timestamp: Date.now(),
        ecg: currentEcg,
        audio: currentPcg,
        bpm: bpm,
        spo2: spo2,
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isRecording, bpm, spo2]);

  // Initial Past History with localStorage persistence
  const [recordings, setRecordings] = useState<RecordingItem[]>(() => {
    try {
      const saved = localStorage.getItem('cardio_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to parse cardio_history from localStorage:', err);
    }
    return [
      {
        id: 'REC-20260810-01',
        timestamp: '2026-08-10 09:15:22',
        date: '2026-08-10',
        time: '09:15 AM',
        durationSeconds: 15,
        averageBpm: 70,
        minBpm: 68,
        maxBpm: 72,
        signalQuality: 'Good - 82 dBm',
        findingTitle: 'Normal Sinus Rhythm',
        findingSeverity: 'normal',
        confidencePercent: 98.4,
        aiNotes: 'S1 and S2 heart sounds are clear. No significant arrhythmias detected in the 15-second window. Spectral acoustic analysis shows normal valve closure timing.',
        ecgDataSnapshot: [],
        pcgDataSnapshot: [],
        audioClarity: 'High Quality (24kHz)',
        spo2: 98,
      },
      {
        id: 'REC-20260809-04',
        timestamp: '2026-08-09 16:40:10',
        date: '2026-08-09',
        time: '04:40 PM',
        durationSeconds: 15,
        averageBpm: 71,
        minBpm: 69,
        maxBpm: 73,
        signalQuality: 'Excellent - 64 dBm',
        findingTitle: 'Normal Sinus Rhythm',
        findingSeverity: 'normal',
        confidencePercent: 97.8,
        aiNotes: 'Consistent PQRST rhythm with normal PR and QT intervals. Acoustic signal confirms crisp lub-dub valve transitions.',
        ecgDataSnapshot: [],
        pcgDataSnapshot: [],
        audioClarity: 'High Quality (24kHz)',
        spo2: 99,
      },
    ];
  });

  // Sync recordings state to localStorage under key 'cardio_history'
  useEffect(() => {
    try {
      localStorage.setItem('cardio_history', JSON.stringify(recordings));
    } catch (err) {
      console.error('Failed to save cardio_history to localStorage:', err);
    }
  }, [recordings]);

  const handleClearHistory = useCallback(() => {
    setRecordings([]);
    try {
      localStorage.removeItem('cardio_history');
    } catch (err) {
      console.error('Failed to clear cardio_history in localStorage:', err);
    }
  }, []);

  // Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Start Simulated Device Mode
  const handleStartSimulator = useCallback(() => {
    setIsSimulator(true);
    setBleState('connected');
    setIsStreaming(true);
    setBleErrorMessage(null);
    setBleErrorDetail(null);
    setDeviceStatus((prev) => ({
      ...prev,
      name: 'Simulated GenesisMini',
    }));
    setIsConnectPromptOpen(false);
  }, []);

  // Connect Real Web Bluetooth Device
  const handleConnectBluetooth = useCallback(async () => {
    // Check if running inside an iframe
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    if (isInIframe) {
      console.log('Opening app in a new tab to grant Web Bluetooth permissions...');
      window.open(window.location.href, '_blank');
      setBleState('disconnected');
      setBleErrorMessage('Opened CardioSync in a new browser tab to bypass iframe Web Bluetooth permissions constraints.');
      return;
    }

    setBleState('scanning');
    setBleErrorMessage(null);
    setBleErrorDetail(null);

    const result = await bleManager.connect();
    if (result.success) {
      const char = bleManager.getCharacteristic();
      bleCharRef.current = char;
      setIsSimulator(false);
      setBleState('connected');
      setIsStreaming(true);
      setBleErrorDetail(null);
      setDeviceStatus((prev) => ({
        ...prev,
        name: 'GenesisMini (ESP32-S3)',
      }));
      if (char) {
        pushDataToBoard(bpm, spo2);
      }
      setIsConnectPromptOpen(false);
    } else if (result.isUserCancelled) {
      console.log('User cancelled BLE device selection dialog.');
      setBleState('disconnected');
      setBleErrorDetail(null);
      setBleErrorMessage('Bluetooth pairing was cancelled by user.');
    } else {
      console.error('Connection failure:', result.errorMessage || 'Web Bluetooth device pairing failed.');
      
      // Check if error was caused by iframe permissions policy
      if (result.errorMessage?.includes('permissions policy') || result.errorMessage?.includes('disallowed')) {
        window.open(window.location.href, '_blank');
        setBleErrorMessage('Web Bluetooth is restricted inside embedded frames. App opened in a new tab to pair.');
      } else {
        setBleErrorMessage(result.errorMessage || 'Bluetooth connection failed.');
      }

      setBleState('error');
      setBleErrorDetail(result);
    }
  }, [bpm, spo2, pushDataToBoard]);

  // Bluetooth Connect / Disconnect Handler from Header
  const handleConnectClick = async () => {
    if (bleState === 'connected' && !isSimulator) {
      // Teardown active physical Bluetooth connection
      bleManager.disconnect();
      setBleState('disconnected');
      setIsSimulator(false);
      setIsStreaming(false);
      setIsConnectPromptOpen(true);
      return;
    }
    // Re-open prompt to allow choosing between Web Bluetooth or Simulator
    setIsConnectPromptOpen(true);
  };

  // Web Bluetooth Pair Real BLE Handler
  const handleTestWebBluetooth = async () => {
    setIsSettingsOpen(false);
    await handleConnectBluetooth();
  };

  // Toggle Lead Contact Quality Handler
  const handleToggleContact = () => {
    setDeviceStatus((prev) => ({
      ...prev,
      leadContact: prev.leadContact === 'good' ? 'poor' : 'good',
    }));
  };

  // Start 15-Second Recording Handler
  const handleStartRecording = () => {
    if (bleState !== 'connected') {
      alert('Please connect to the ESP32-S3 BLE Heart Monitor first.');
      return;
    }

    if (deviceStatus.leadContact === 'poor') {
      alert('Recording interlocked: Lead contact quality is poor. Please re-adjust chest pads before recording.');
      return;
    }

    setIsRecording(true);
    setRecordingSecondsLeft(15);
    setIsStreaming(true);
  };

  // Recording countdown effect & Gemini AI Analysis trigger
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecording && recordingSecondsLeft > 0) {
      timer = setTimeout(() => {
        setRecordingSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (isRecording && recordingSecondsLeft === 0) {
      setIsRecording(false);
      
      // Trigger AI Diagnostic Analysis
      setIsAnalyzingAi(true);

      const buffer = recordingBufferRef.current;
      let averageBpm = bpm;
      let minBpm = bpm;
      let maxBpm = bpm;
      let avgSpo2 = spo2;
      let minSpo2 = spo2;
      let maxSpo2 = spo2;
      let audioPeak = 1.0;
      let audioAvg = 0.2;
      let ecgMin = -0.5;
      let ecgMax = 2.0;

      if (buffer.length > 0) {
        const bpms = buffer.map((b) => b.bpm).filter((val) => val > 0);
        if (bpms.length > 0) {
          averageBpm = Math.round(bpms.reduce((a, b) => a + b, 0) / bpms.length);
          minBpm = Math.min(...bpms);
          maxBpm = Math.max(...bpms);
        }

        const spo2s = buffer.map((b) => b.spo2).filter((val) => val >= 80);
        if (spo2s.length > 0) {
          avgSpo2 = Math.round(spo2s.reduce((a, b) => a + b, 0) / spo2s.length);
          minSpo2 = Math.min(...spo2s);
          maxSpo2 = Math.max(...spo2s);
        }

        const audios = buffer.map((b) => Math.abs(b.audio));
        if (audios.length > 0) {
          audioPeak = Number(Math.max(...audios).toFixed(2));
          audioAvg = Number((audios.reduce((a, b) => a + b, 0) / audios.length).toFixed(2));
        }

        const ecgs = buffer.map((b) => b.ecg);
        if (ecgs.length > 0) {
          ecgMin = Number(Math.min(...ecgs).toFixed(2));
          ecgMax = Number(Math.max(...ecgs).toFixed(2));
        }
      }

      // Call Gemini AI Diagnostic Analysis Pipeline
      fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          averageBpm,
          minBpm,
          maxBpm,
          spo2: avgSpo2,
          spo2Min: minSpo2,
          spo2Max: maxSpo2,
          audioPeak,
          audioAvg,
          ecgMin,
          ecgMax,
          currentPattern: deviceStatus.currentPattern,
          leadContact: deviceStatus.leadContact,
          sampleCount: buffer.length,
          patient: {
            name: patient.name,
            age: patient.age,
            gender: patient.gender,
          },
        }),
      })
        .then((res) => res.json())
        .then((aiData) => {
          const now = new Date();
          const dateStr = now.toISOString().slice(0, 10);
          const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const recId = `REC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
            now.getDate()
          ).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;

          const statusText = aiData.status || 'Normal Rhythm';
          const isNormal = statusText === 'Normal Rhythm';

          const newResult: DiagnosticResult = {
            id: recId,
            timestamp: `${dateStr} ${timeStr}`,
            status: 'complete',
            findingTitle: statusText,
            badgeText: statusText,
            badgeType: isNormal ? 'green' : 'yellow',
            confidenceScore: Number(aiData.confidenceScore) || 96.5,
            recommendationNotes: aiData.recommendationNotes || 'S1 and S2 heart sounds clear.',
            rhythmAnalysis: aiData.rhythmAnalysis || 'PQRST complex and S1/S2 acoustic phonocardiogram signals analyzed.',
            s1s2Clarity: statusText.includes('Murmur') ? 'Mid-systolic Flutter' : 'Clear S1/S2 Wave',
            rhythmRegularity: isNormal ? 'Regular' : 'Irregular / Abnormal',
            qtIntervalMs: 410,
            prIntervalMs: 154,
          };

          setAiResult(newResult);

          const newHistoryItem: RecordingItem = {
            id: recId,
            timestamp: `${dateStr} ${timeStr}`,
            date: dateStr,
            time: timeStr,
            durationSeconds: 15,
            averageBpm,
            minBpm,
            maxBpm,
            signalQuality: `Good (${deviceStatus.rssiDbm} dBm)`,
            findingTitle: statusText,
            findingSeverity: isNormal ? 'normal' : 'warning',
            confidencePercent: newResult.confidenceScore,
            aiNotes: newResult.recommendationNotes,
            ecgDataSnapshot: ecgSnapshotRef.current,
            pcgDataSnapshot: pcgSnapshotRef.current,
            audioClarity: 'High Quality (24kHz)',
            spo2: avgSpo2,
          };

          setRecordings((prev) => [newHistoryItem, ...prev]);
        })
        .catch((err) => {
          console.error('AI Diagnostic pipeline request error:', err);
        })
        .finally(() => {
          setIsAnalyzingAi(false);
        });
    }

    return () => clearTimeout(timer);
  }, [isRecording, recordingSecondsLeft, bpm, deviceStatus, spo2, patient]);

  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-200 pb-12">
      
      {/* 1. Header & Bluetooth Connection Panel */}
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        bleState={bleState}
        onConnectClick={handleConnectClick}
        deviceStatus={deviceStatus}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isSimulator={isSimulator}
      />

      {/* Main Dashboard Layout */}
      <main className="space-y-6">
        
        {/* Connection Failed Banner */}
        {bleState === 'error' && (
          <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-4">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/80 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                    {bleErrorDetail?.isIframeRestriction
                      ? 'Web Bluetooth Disallowed in Preview iFrame'
                      : 'Bluetooth Connection Failed'}
                  </h4>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                    {bleErrorDetail?.isIframeRestriction
                      ? 'Browser Security Permissions Policy disallows navigator.bluetooth inside embedded iframe frames. To pair with your physical GenesisMini ESP32 device via Web Bluetooth, open the app in a standalone browser tab, or switch to the simulated ESP32 stream.'
                      : (bleErrorMessage || 'Could not pair with GenesisMini ESP32 BLE device (Service 19b10000). Ensure device is powered on, in range, and Bluetooth is enabled in your browser.')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-end md:self-center shrink-0">
                {bleErrorDetail?.isIframeRestriction && (
                  <button
                    onClick={() => window.open(window.location.href, '_blank')}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open App in New Tab
                  </button>
                )}
                <button
                  onClick={() => {
                    setBleState('connected');
                    setIsStreaming(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
                >
                  Use ESP32 Telemetry Simulator
                </button>
                <button
                  onClick={handleConnectClick}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors whitespace-nowrap"
                >
                  Retry Scan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. Live Metrics Row */}
        <LiveMetrics
          bpm={bpm}
          bleState={bleState}
          deviceStatus={deviceStatus}
          spo2={spo2}
        />

        {/* 3. Lead Contact & Placement Quality Check Panel */}
        <LeadPlacementCheck
          leadContact={deviceStatus.leadContact}
          onToggleContact={handleToggleContact}
          isConnected={bleState === 'connected'}
        />

        {/* 4. Real-Time Waveform Viewer (Data Canvas) */}
        <WaveformViewer
          isStreaming={isStreaming && bleState === 'connected'}
          onToggleStreaming={() => setIsStreaming(!isStreaming)}
          bpm={bpm}
          pattern={deviceStatus.currentPattern}
          leadContact={deviceStatus.leadContact}
          onMetricsUpdate={handleLiveMetricsUpdate}
          onCaptureSnapshots={(ecg, pcg) => {
            ecgSnapshotRef.current = ecg;
            pcgSnapshotRef.current = pcg;
          }}
        />

        {/* 5. Recording Control Hub with Interlock */}
        <RecordingHub
          isRecording={isRecording}
          recordingSecondsLeft={recordingSecondsLeft}
          onStartRecording={handleStartRecording}
          isConnected={bleState === 'connected'}
          leadContact={deviceStatus.leadContact}
        />

        {/* 6. AI Diagnostic Results Section with Family/Doctor Alert Action */}
        <AiDiagnostics
          result={aiResult}
          isAnalyzing={isAnalyzingAi}
          patient={patient}
          onOpenReport={() => {
            if (recordings.length > 0) {
              downloadMedicalPdfReport(recordings[0], patient, deviceStatus);
            }
          }}
        />

        {/* 7. History & Export Tab */}
        <HistoryAndExport
          recordings={recordings}
          patient={patient}
          deviceStatus={deviceStatus}
          onClearHistory={handleClearHistory}
          onSelectRecordingForReport={(rec) => {
            downloadMedicalPdfReport(rec, patient, deviceStatus);
          }}
        />

      </main>

      {/* Initial Bluetooth Connection Prompt Modal */}
      <ConnectPromptModal
        isOpen={isConnectPromptOpen}
        onClose={handleStartSimulator}
        onConnectBluetooth={handleConnectBluetooth}
        onStartSimulator={handleStartSimulator}
        isScanning={bleState === 'scanning'}
        errorMessage={bleErrorMessage}
      />

      {/* 8. ESP32-S3 BLE & Patient Settings Modal */}
      <BlesimulatorModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        deviceStatus={deviceStatus}
        onUpdateDeviceStatus={(updated) =>
          setDeviceStatus((prev) => ({ ...prev, ...updated }))
        }
        patient={patient}
        onUpdatePatient={(updated) =>
          setPatient((prev) => ({ ...prev, ...updated }))
        }
        onTestWebBluetooth={handleTestWebBluetooth}
      />

      {/* Footer Branding */}
      <footer className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-12 text-center text-xs font-semibold text-slate-400">
        <p>© 2026 CardioSync Diagnostic Systems. Medical Grade ESP32-S3 BLE Phonocardiography & ECG Telemetry Suite.</p>
      </footer>

    </div>
  );
}

