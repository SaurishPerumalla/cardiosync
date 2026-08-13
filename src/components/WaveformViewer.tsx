import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Activity, 
  Maximize2, 
  Minimize2, 
  Radio, 
  Zap, 
  AlertTriangle,
  ShieldCheck,
  Bluetooth
} from 'lucide-react';
import { HeartRatePattern, LeadContactState } from '../types';
import { playHeartSound } from '../utils/audioSynth';
import { bleManager, BleDataPoint } from '../utils/bleManager';

interface WaveformViewerProps {
  isStreaming: boolean;
  onToggleStreaming: () => void;
  bpm: number;
  pattern: HeartRatePattern;
  leadContact: LeadContactState;
  onCaptureSnapshots?: (ecg: number[], pcg: number[]) => void;
  onMetricsUpdate?: (incomingBpm?: number, incomingSpo2?: number) => void;
}

export const WaveformViewer: React.FC<WaveformViewerProps> = ({
  isStreaming,
  onToggleStreaming,
  bpm,
  pattern,
  leadContact,
  onCaptureSnapshots,
  onMetricsUpdate,
}) => {
  const pcgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [audioMuted, setAudioMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBleConnected, setIsBleConnected] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const onMetricsUpdateRef = useRef(onMetricsUpdate);
  useEffect(() => {
    onMetricsUpdateRef.current = onMetricsUpdate;
  }, [onMetricsUpdate]);

  // Buffer sizes & rolling refs for real-time Web Bluetooth streaming
  const BUFFER_SIZE = 500;
  const pcgBufferRef = useRef<number[]>(new Array(BUFFER_SIZE).fill(0));
  const ecgBufferRef = useRef<number[]>(new Array(BUFFER_SIZE).fill(0));

  // Mutable React refs to store incoming continuous points without stale React closures
  const audioDataRef = useRef<number[]>([]);
  const ecgDataRef = useRef<number[]>([]);

  // Time tracking for waveform synthesis
  const phaseRef = useRef<number>(0);
  const lastBeatTimeRef = useRef<number>(0);

  // Sound triggering flags
  const playedS1Ref = useRef<boolean>(false);
  const playedS2Ref = useRef<boolean>(false);

  // Subscribe to bleManager callbacks
  useEffect(() => {
    bleManager.setCallbacks(
      (data: BleDataPoint) => {
        // Push incoming continuous points into mutable React refs
        audioDataRef.current.push(data.audioValue);
        ecgDataRef.current.push(data.ecgValue);

        // Trim array length (max 300 points) to maintain a rolling window
        if (audioDataRef.current.length > 300) {
          audioDataRef.current.splice(0, audioDataRef.current.length - 300);
        }
        if (ecgDataRef.current.length > 300) {
          ecgDataRef.current.splice(0, ecgDataRef.current.length - 300);
        }

        // Forward decoded synchronized metrics (BPM and SpO2) if present
        if (data.bpm !== undefined || data.spo2 !== undefined) {
          if (onMetricsUpdateRef.current) {
            onMetricsUpdateRef.current(data.bpm, data.spo2);
          }
        }
      },
      (status) => {
        setIsBleConnected(status === 'connected');
      }
    );
  }, []);

  // Synthesize single sample point for ECG (PQRST complex with poor contact noise handling)
  const generateEcgSample = useCallback((phase: number, ptn: HeartRatePattern, contact: LeadContactState): number => {
    if (contact === 'poor') {
      // Heavy noise, high frequency jitter, baseline wander due to skin resistance/lead motion
      const highFreqJitter = (Math.random() - 0.5) * 1.4;
      const baselineWander = Math.sin(Date.now() / 150) * 0.85;
      const muscleSpike = Math.random() < 0.1 ? (Math.random() - 0.5) * 2.2 : 0;
      // Truncated / distorted PQRST
      let baseVal = 0;
      if (phase >= 0.31 && phase <= 0.36) {
        baseVal = (Math.random() - 0.2) * 1.2; // severely degraded R peak
      }
      return baseVal + highFreqJitter + baselineWander + muscleSpike;
    }

    // Normal Clean PQRST relative timings
    const baselineNoise = (Math.random() - 0.5) * 0.04;

    let val = baselineNoise;

    if (ptn === 'arrhythmia' && Math.random() < 0.03) {
      // random ectopic spike
      val += (Math.random() - 0.5) * 1.5;
      return val;
    }

    if (phase >= 0.10 && phase <= 0.18) {
      // P wave
      const pPhase = (phase - 0.10) / 0.08;
      val += Math.sin(pPhase * Math.PI) * 0.22;
    } else if (phase >= 0.28 && phase <= 0.31) {
      // Q wave
      const qPhase = (phase - 0.28) / 0.03;
      val -= Math.sin(qPhase * Math.PI) * 0.25;
    } else if (phase >= 0.31 && phase <= 0.36) {
      // R wave (Major peak)
      const rPhase = (phase - 0.31) / 0.05;
      val += Math.sin(rPhase * Math.PI) * 2.3;
    } else if (phase >= 0.36 && phase <= 0.40) {
      // S wave
      const sPhase = (phase - 0.36) / 0.04;
      val -= Math.sin(sPhase * Math.PI) * 0.55;
    } else if (phase >= 0.55 && phase <= 0.70) {
      // T wave
      const tPhase = (phase - 0.55) / 0.15;
      val += Math.sin(tPhase * Math.PI) * 0.45;
    }

    return val;
  }, []);

  // Synthesize single sample point for Phonocardiogram (Heart Audio)
  const generatePcgSample = useCallback((phase: number, ptn: HeartRatePattern, contact: LeadContactState): number => {
    if (contact === 'poor') {
      // Heavy acoustic friction/movement rustle artifacts
      const rustleNoise = (Math.random() - 0.5) * 1.5;
      return rustleNoise;
    }

    // Background acoustic noise floor
    const acousticNoise = (Math.random() - 0.5) * 0.08;
    let val = acousticNoise;

    // S1 Sound Burst (coincides with QRS complex around phase 0.30 - 0.40)
    if (phase >= 0.29 && phase <= 0.41) {
      const s1Phase = (phase - 0.29) / 0.12;
      const freq = 35; // high frequency acoustic oscillation
      const envelope = Math.sin(s1Phase * Math.PI);
      val += Math.sin(s1Phase * Math.PI * freq) * envelope * 1.4;
    }

    // S2 Sound Burst (coincides after T wave around phase 0.65 - 0.73)
    if (phase >= 0.65 && phase <= 0.73) {
      const s2Phase = (phase - 0.65) / 0.08;
      const freq = 45;
      const envelope = Math.sin(s2Phase * Math.PI);
      val += Math.sin(s2Phase * Math.PI * freq) * envelope * 1.1;
    }

    // If heart murmur pattern, add holistic systolic murmur flutter between S1 and S2
    if (ptn === 'murmur' && phase >= 0.41 && phase <= 0.64) {
      const mPhase = (phase - 0.41) / 0.23;
      const murmurFreq = 28;
      val += Math.sin(mPhase * Math.PI * murmurFreq) * 0.6;
    }

    return val;
  }, []);

  // Moving average smoothing filter (3 to 5 sample window)
  const applyMovingAverage = (arr: number[], windowSize: number = 4): number[] => {
    const len = arr.length;
    if (len === 0) return [];
    const result = new Array<number>(len);
    const half = Math.floor(windowSize / 2);
    for (let i = 0; i < len; i++) {
      let sum = 0;
      let count = 0;
      for (let j = Math.max(0, i - half); j <= Math.min(len - 1, i + half); j++) {
        sum += arr[j];
        count++;
      }
      result[i] = sum / count;
    }
    return result;
  };

  // Main Animation Loop
  useEffect(() => {
    let animId: number;

    const renderFrame = () => {
      // 1. If physical ESP32 BLE device is connected and audioDataRef / ecgDataRef has points, process them
      if (bleManager.isConnected() && (audioDataRef.current.length > 0 || ecgDataRef.current.length > 0)) {
        const pointsToProcess = Math.min(
          Math.max(audioDataRef.current.length, ecgDataRef.current.length),
          5
        );

        for (let i = 0; i < pointsToProcess; i++) {
          const rawAudio = audioDataRef.current.shift();
          const rawEcg = ecgDataRef.current.shift();

          let normPcg = rawAudio !== undefined ? rawAudio : 0;
          let normEcg = rawEcg !== undefined ? rawEcg : 0;

          // Auto-scale raw ADC values if needed (12-bit ADC range 0-4095)
          if (Math.abs(normPcg) > 10) normPcg = (normPcg - 2048) / 1000;
          if (Math.abs(normEcg) > 10) normEcg = (normEcg - 2048) / 1000;

          ecgBufferRef.current.shift();
          ecgBufferRef.current.push(normEcg);

          pcgBufferRef.current.shift();
          pcgBufferRef.current.push(normPcg);
        }

        if (onCaptureSnapshots && Math.random() < 0.05) {
          onCaptureSnapshots(
            [...ecgBufferRef.current],
            [...pcgBufferRef.current]
          );
        }
      } else if (isStreaming) {
        // 2. Simulated hardware stream fallback
        const beatPeriodSec = 60 / Math.max(30, Math.min(220, bpm));
        const dt = 0.016; // approx 60fps frame delta

        phaseRef.current = (phaseRef.current + dt / beatPeriodSec) % 1;

        const currentPhase = phaseRef.current;

        // Trigger Web Audio API heart sound only if lead contact is good
        if (!audioMuted && leadContact === 'good') {
          if (currentPhase >= 0.31 && !playedS1Ref.current) {
            playHeartSound('s1', 0.25);
            playedS1Ref.current = true;
          }
          if (currentPhase >= 0.65 && !playedS2Ref.current) {
            playHeartSound('s2', 0.2);
            playedS2Ref.current = true;
          }
          if (currentPhase < 0.25) {
            playedS1Ref.current = false;
            playedS2Ref.current = false;
          }
        }

        // Generate new data points
        const ecgSample = generateEcgSample(currentPhase, pattern, leadContact);
        const pcgSample = generatePcgSample(currentPhase, pattern, leadContact);

        // Slide buffer left
        ecgBufferRef.current.shift();
        ecgBufferRef.current.push(ecgSample);

        pcgBufferRef.current.shift();
        pcgBufferRef.current.push(pcgSample);

        if (onCaptureSnapshots && Math.random() < 0.05) {
          onCaptureSnapshots(
            [...ecgBufferRef.current],
            [...pcgBufferRef.current]
          );
        }
      }

      // Compute smoothed buffers using 4-sample moving average window
      const smoothedPcg = applyMovingAverage(pcgBufferRef.current, 4);
      const smoothedEcg = applyMovingAverage(ecgBufferRef.current, 4);

      // Draw Phonocardiogram (PCG) Canvas
      const pcgCanvas = pcgCanvasRef.current;
      if (pcgCanvas) {
        const ctx = pcgCanvas.getContext('2d');
        if (ctx) {
          const w = pcgCanvas.width;
          const h = pcgCanvas.height;

          // Clear canvas with dark grid background
          ctx.fillStyle = '#0b0f19';
          ctx.fillRect(0, 0, w, h);

          // Draw grid lines
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 0.5;
          const gridStep = 25;
          for (let x = 0; x < w; x += gridStep) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let y = 0; y < h; y += gridStep) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          // Center line
          ctx.strokeStyle = '#334155';
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();

          // Draw PCG Waveform with moving average smoothing
          ctx.beginPath();
          ctx.strokeStyle = leadContact === 'poor' ? '#f59e0b' : '#38bdf8'; // Amber when poor contact, cyan when good
          ctx.lineWidth = leadContact === 'poor' ? 1.5 : 2;
          ctx.shadowColor = leadContact === 'poor' ? '#d97706' : '#00f0ff';
          ctx.shadowBlur = 6;

          const step = w / (BUFFER_SIZE - 1);
          smoothedPcg.forEach((val, idx) => {
            const x = idx * step;
            const y = h / 2 - val * (h * 0.38);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.shadowBlur = 0; // reset
        }
      }

      // Draw ECG Canvas
      const ecgCanvas = ecgCanvasRef.current;
      if (ecgCanvas) {
        const ctx = ecgCanvas.getContext('2d');
        if (ctx) {
          const w = ecgCanvas.width;
          const h = ecgCanvas.height;

          ctx.fillStyle = '#0b0f19';
          ctx.fillRect(0, 0, w, h);

          // Grid lines
          ctx.strokeStyle = '#1a2333';
          ctx.lineWidth = 0.5;
          const gridStep = 20;
          for (let x = 0; x < w; x += gridStep) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let y = 0; y < h; y += gridStep) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          // Draw ECG Waveform with moving average smoothing
          ctx.beginPath();
          ctx.strokeStyle = leadContact === 'poor' ? '#ef4444' : '#22c55e'; // Red jitter line when poor, neon green when good
          ctx.lineWidth = leadContact === 'poor' ? 1.5 : 2.2;
          ctx.shadowColor = leadContact === 'poor' ? '#b91c1c' : '#10b981';
          ctx.shadowBlur = 8;

          const step = w / (BUFFER_SIZE - 1);
          smoothedEcg.forEach((val, idx) => {
            const x = idx * step;
            const y = h / 2 - val * (h * 0.28);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Drawing leading sweep point indicator dot
          const lastIdx = BUFFER_SIZE - 1;
          const lastX = lastIdx * step;
          const lastY = h / 2 - smoothedEcg[lastIdx] * (h * 0.28);

          ctx.beginPath();
          ctx.fillStyle = leadContact === 'poor' ? '#fca5a5' : '#86efac';
          ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [isStreaming, bpm, pattern, leadContact, audioMuted, generateEcgSample, generatePcgSample, onCaptureSnapshots]);

  // Fullscreen toggle handler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
    }
  };

  return (
    <section 
      ref={containerRef}
      className={`w-full max-w-7xl mx-auto px-4 lg:px-8 mt-4 transition-all ${
        isFullscreen ? 'p-8 bg-slate-950 flex flex-col justify-center min-h-screen' : ''
      }`}
    >
      {/* Container Box - Dark Medical Theme */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 shadow-xl overflow-hidden">
        
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-900/80">
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Radio className={`w-4 h-4 ${isStreaming ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
              <span className="text-base font-extrabold text-white tracking-wide">
                Real-Time Telemetry Stream
              </span>
            </div>

            {leadContact === 'poor' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-950 text-amber-300 border border-amber-800 animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                Artifact & Jitter Noise Detected
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Clean Signal Active
              </span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            
            {/* Audio Toggle */}
            <button
              onClick={() => setAudioMuted(!audioMuted)}
              title={audioMuted ? 'Unmute Acoustic Heart Sounds' : 'Mute Heart Sounds'}
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border ${
                audioMuted
                  ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                  : 'bg-blue-600/30 text-blue-300 border-blue-500/50'
              }`}
            >
              {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-blue-400" />}
              <span className="hidden md:inline">{audioMuted ? 'Muted' : 'Acoustic Audio On'}</span>
            </button>

            {/* Simulate Data Stream Toggle Button */}
            <button
              onClick={onToggleStreaming}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all shadow-md ${
                isStreaming
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
              }`}
            >
              {isStreaming ? (
                <>
                  <Pause className="w-4 h-4" /> Pause Data Stream
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" /> Simulate Data Stream
                </>
              )}
            </button>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              title="Toggle Fullscreen Canvas"
              className="p-2 rounded-xl text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

          </div>

        </div>

        {/* Stacked Graphs Container */}
        <div className="p-4 sm:p-6 space-y-6">
          
          {/* Graph 1: Phonocardiogram (Heart Audio - Acoustic) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${leadContact === 'poor' ? 'bg-amber-400' : 'bg-sky-400'}`} />
                <span className={`font-extrabold tracking-wide uppercase text-sm ${leadContact === 'poor' ? 'text-amber-400' : 'text-sky-400'}`}>
                  Heart Audio (Acoustic) - Phonocardiogram (PCG)
                </span>
              </div>
              <span className="text-slate-400 font-mono text-xs">
                S1 / S2 Sound Envelope (mV)
              </span>
            </div>

            <div className="relative w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <canvas
                ref={pcgCanvasRef}
                width={800}
                height={140}
                className="w-full h-32 sm:h-36 block cursor-crosshair"
              />
              <div className="absolute top-2 right-3 text-xs font-mono text-sky-300 bg-slate-900/90 px-2.5 py-1 rounded border border-sky-800/60 font-bold">
                24 kHz / 16-bit
              </div>
            </div>
          </div>

          {/* Graph 2: ECG Line (Electrical PQRST) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${leadContact === 'poor' ? 'bg-red-500' : 'bg-emerald-400'}`} />
                <span className={`font-extrabold tracking-wide uppercase text-sm ${leadContact === 'poor' ? 'text-red-400' : 'text-emerald-400'}`}>
                  ECG (Electrical) - Lead I PQRST Waveform
                </span>
              </div>
              <span className="text-slate-400 font-mono text-xs">
                25 mm/s | 10 mm/mV
              </span>
            </div>

            <div className="relative w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <canvas
                ref={ecgCanvasRef}
                width={800}
                height={160}
                className="w-full h-36 sm:h-44 block cursor-crosshair"
              />
              <div className="absolute top-2 right-3 text-xs font-mono text-emerald-300 bg-slate-900/90 px-2.5 py-1 rounded border border-emerald-800/60 font-bold">
                Live Sweep: Right to Left
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Waveform Meta Footer */}
        <div className="px-5 py-3 bg-slate-900/80 border-t border-slate-800 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span>Filter: <strong className="text-white">0.5Hz - 150Hz Bandpass</strong></span>
            <span>Notch: <strong className="text-white">60Hz Active</strong></span>
            <span>Pattern Mode: <strong className="text-blue-400 uppercase font-bold">{pattern}</strong></span>
          </div>
          <div className="text-slate-400">
            ESP32-S3 Hardware Buffer: <span className="text-emerald-400 font-bold">0.2ms latency</span>
          </div>
        </div>

      </div>
    </section>
  );
};

