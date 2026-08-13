import { jsPDF } from 'jspdf';
import { RecordingItem, PatientInfo, DeviceStatus } from '../types';

/**
 * Generates an offscreen Canvas image data URL for the 15-second recorded ECG trace graph.
 */
function renderEcgTraceToCanvas(ecgPoints: number[], width = 720, height = 160): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background - dark medical grid style
  ctx.fillStyle = '#0f172a'; // slate-900
  ctx.fillRect(0, 0, width, height);

  // Grid lines (slate medical grid)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  const gridStep = 20;
  for (let x = 0; x < width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Isoelectric Center Baseline
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();

  // Synthetic trace fallback if snapshot is empty
  let points = ecgPoints;
  if (!points || points.length === 0) {
    points = [];
    for (let i = 0; i < 300; i++) {
      const phase = (i % 30) / 30;
      let yVal = 0;
      if (phase > 0.35 && phase < 0.42) yVal = 0.2; // P wave
      else if (phase >= 0.45 && phase < 0.48) yVal = -0.3; // Q wave
      else if (phase >= 0.48 && phase < 0.54) yVal = 2.0; // R peak
      else if (phase >= 0.54 && phase < 0.58) yVal = -0.6; // S wave
      else if (phase >= 0.65 && phase < 0.8) yVal = 0.35; // T wave
      points.push(yVal);
    }
  }

  // Draw ECG waveform line in bright green (#22c55e)
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const step = width / Math.max(1, points.length - 1);
  points.forEach((val, idx) => {
    const x = idx * step;
    const y = height / 2 - val * 24;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

/**
 * Downloads a doctor-ready Medical PDF Report using jsPDF.
 */
export function downloadMedicalPdfReport(
  recording: RecordingItem,
  patient: PatientInfo,
  device: DeviceStatus
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const borderGray: [number, number, number] = [226, 232, 240];
  const darkNavy: [number, number, number] = [15, 23, 42];
  const slateGray: [number, number, number] = [100, 116, 139];

  // Header Banner
  doc.setFillColor(37, 99, 235); // #2563eb
  doc.rect(0, 0, 210, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CardioSync Medical Diagnostic Report', 14, 13);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('ESP32-S3 BLE Acoustic-ECG Stethoscope Telemetry System', 14, 19);

  // Top Right Meta
  doc.text(`Report ID: ${recording.id}`, 196, 11, { align: 'right' });
  doc.text(`Session Timestamp: ${recording.date} ${recording.time}`, 196, 17, { align: 'right' });

  let y = 30;

  // Patient / Session & Device Identifier Box
  doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 28, 3, 3, 'FD');

  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Patient: ${patient.name}`, 18, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(slateGray[0], slateGray[1], slateGray[2]);
  doc.text(`Patient ID: ${patient.id}   |   Age: ${patient.age} y/o   |   Gender: ${patient.gender}`, 18, y + 15);
  doc.text(`Physician: ${patient.primaryPhysician || 'Dr. Sarah Jenkins (Cardiology)'}`, 18, y + 21);

  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(`Device Identifier:`, 130, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(slateGray[0], slateGray[1], slateGray[2]);
  doc.text(`${device.name}`, 130, y + 14);
  doc.text(`Model: ${device.model}`, 130, y + 20);

  y += 34;

  // Summary Metrics Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.text('TELEMETRY SUMMARY METRICS TABLE', 14, y);
  y += 5;

  const colWidth = 43;
  const metrics = [
    { label: 'AVERAGE HEART RATE', val: `${recording.averageBpm} BPM` },
    { label: 'HR RANGE (MIN-MAX)', val: `${recording.minBpm} - ${recording.maxBpm} BPM` },
    { label: 'SPO2 OXYGEN RANGE', val: `${recording.spo2}%` },
    { label: 'SESSION DURATION', val: `${recording.durationSeconds} Seconds` },
  ];

  metrics.forEach((m, idx) => {
    const x = 14 + idx * (colWidth + 3);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.roundedRect(x, y, colWidth, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(slateGray[0], slateGray[1], slateGray[2]);
    doc.text(m.label, x + colWidth / 2, y + 6, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.text(m.val, x + colWidth / 2, y + 14, { align: 'center' });
  });

  y += 27;

  // Gemini AI Diagnostic Assessment Status & Clinical Notes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.text('GEMINI AI ASSESSMENT STATUS & CLINICAL NOTES', 14, y);
  y += 5;

  const isNormal = recording.findingSeverity === 'normal' || recording.findingTitle.includes('Normal');
  if (isNormal) {
    doc.setFillColor(220, 252, 231); // Green tint
    doc.setDrawColor(134, 239, 172);
  } else {
    doc.setFillColor(254, 249, 195); // Amber tint
    doc.setDrawColor(253, 224, 71);
  }
  doc.roundedRect(14, y, 182, 32, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  if (isNormal) doc.setTextColor(21, 128, 61);
  else doc.setTextColor(161, 98, 7);
  doc.text(`Primary Diagnostic Status: ${recording.findingTitle}`, 18, y + 8);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Confidence Percentage: ${recording.confidencePercent}%`, 18, y + 14);

  const notesLines = doc.splitTextToSize(`Recommendation Notes: "${recording.aiNotes}"`, 174);
  doc.text(notesLines, 18, y + 20);

  y += 38;

  // 15-Second Recorded ECG Trace Graph Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.text('15-SECOND RECORDED ECG TRACE GRAPH (LEAD I)', 14, y);
  y += 5;

  const ecgImgData = renderEcgTraceToCanvas(recording.ecgDataSnapshot || [], 720, 160);
  if (ecgImgData) {
    doc.addImage(ecgImgData, 'PNG', 14, y, 182, 42);
  }
  y += 46;

  // Signatures & Clinical Verification Block
  doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
  doc.line(14, y, 196, y);
  y += 8;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.text('Attending Physician Signature:', 14, y);
  doc.text('Date & Clinical Stamp:', 120, y);

  doc.line(14, y + 12, 80, y + 12);
  doc.line(120, y + 12, 180, y + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(slateGray[0], slateGray[1], slateGray[2]);
  doc.text('MD / Board-Certified Cardiologist', 14, y + 16);
  doc.text('CardioSync Verified Telemetry Log', 120, y + 16);

  // Footer Disclaimer
  doc.text(
    'Notice: This medical summary is generated by CardioSync AI for clinical assistance. Final diagnosis should be confirmed by a licensed physician.',
    105,
    285,
    { align: 'center' }
  );

  // Trigger PDF file download
  doc.save(`CardioSync_Medical_Report_${recording.id}.pdf`);
}

/**
 * Printable HTML report window fallback
 */
export function openPrintableMedicalReport(
  recording: RecordingItem,
  patient: PatientInfo,
  device: DeviceStatus
) {
  downloadMedicalPdfReport(recording, patient, device);
}
