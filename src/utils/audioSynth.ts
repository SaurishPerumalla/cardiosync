// Web Audio API Synthesizer for realistic S1 ('lub') and S2 ('dub') heart sound pulses

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playHeartSound(type: 's1' | 's2', volume: number = 0.3) {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // S1 (Lub): Lower frequency (approx 60-80 Hz), slightly longer duration
    // S2 (Dub): Higher frequency (approx 100-140 Hz), slightly shorter duration
    const freq = type === 's1' ? 65 : 110;
    const duration = type === 's1' ? 0.12 : 0.08;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  } catch (err) {
    console.warn('Audio playback not allowed yet:', err);
  }
}
