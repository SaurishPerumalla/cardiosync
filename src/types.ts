export type BleConnectionState = 'disconnected' | 'scanning' | 'connected' | 'reconnecting' | 'error';
export type LeadContactState = 'good' | 'poor';

export interface PatientInfo {
  name: string;
  id: string;
  age: number;
  gender: string;
  primaryPhysician?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface RecordingItem {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  durationSeconds: number;
  averageBpm: number;
  minBpm: number;
  maxBpm: number;
  signalQuality: string;
  findingTitle: string;
  findingSeverity: 'normal' | 'warning' | 'critical';
  confidencePercent: number;
  aiNotes: string;
  ecgDataSnapshot: number[];
  pcgDataSnapshot: number[];
  audioClarity: string;
  spo2: number;
}

export type HeartRatePattern = 'normal' | 'bradycardia' | 'tachycardia' | 'murmur' | 'arrhythmia';

export interface DeviceStatus {
  name: string;
  model: string;
  firmware: string;
  batteryLevel: number; // percentage e.g. 85
  rssiDbm: number; // e.g. -64
  samplingRateHz: number; // e.g. 500
  isAudioMuted: boolean;
  gain: number;
  currentPattern: HeartRatePattern;
  leadContact: LeadContactState;
}

export interface DiagnosticResult {
  id: string;
  timestamp: string;
  status: 'complete' | 'analyzing' | 'failed';
  findingTitle: string;
  badgeText: string;
  badgeType: 'green' | 'yellow' | 'red';
  confidenceScore: number;
  recommendationNotes: string;
  rhythmAnalysis?: string;
  s1s2Clarity: string;
  rhythmRegularity: string;
  qtIntervalMs: number;
  prIntervalMs: number;
}

