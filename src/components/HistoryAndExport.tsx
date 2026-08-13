import React, { useState } from 'react';
import { 
  History, 
  Download, 
  FileSpreadsheet, 
  Trash2, 
  Clock, 
  Calendar, 
  Heart, 
  Search, 
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Filter
} from 'lucide-react';
import { RecordingItem, PatientInfo, DeviceStatus } from '../types';
import { downloadMedicalPdfReport } from '../utils/pdfGenerator';

interface HistoryAndExportProps {
  recordings: RecordingItem[];
  patient: PatientInfo;
  deviceStatus: DeviceStatus;
  onClearHistory?: () => void;
  onSelectRecordingForReport: (recording: RecordingItem) => void;
}

export const HistoryAndExport: React.FC<HistoryAndExportProps> = ({
  recordings,
  patient,
  deviceStatus,
  onClearHistory,
  onSelectRecordingForReport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'normal' | 'warning'>('all');

  // Filter recordings
  const filtered = recordings.filter((item) => {
    const matchesSearch =
      item.findingTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.date.includes(searchTerm) ||
      item.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSeverity =
      filterSeverity === 'all' || item.findingSeverity === filterSeverity;

    return matchesSearch && matchesSeverity;
  });

  // CSV Exporter
  const exportCsv = () => {
    if (recordings.length === 0) return;
    const headers = 'ID,Date,Time,Avg BPM,Min BPM,Max BPM,Finding,Severity,Confidence,Notes\n';
    const rows = recordings
      .map(
        (r) =>
          `"${r.id}","${r.date}","${r.time}",${r.averageBpm},${r.minBpm},${r.maxBpm},"${r.findingTitle}","${r.findingSeverity}",${r.confidencePercent}%,"${r.aiNotes.replace(/"/g, '""')}"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CardioSync_Telemetry_Log_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-10 mb-16">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
        
        {/* Section Header & Export Tools */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Recorded Telemetry History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                15-Second Acoustic & ECG Sessions Logged
              </p>
            </div>
          </div>

          {/* Quick Export Tools */}
          <div className="flex items-center gap-2">
            <button
              onClick={exportCsv}
              title="Export telemetry log to CSV"
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Export CSV</span>
            </button>
            {onClearHistory && recordings.length > 0 && (
              <button
                onClick={onClearHistory}
                title="Clear local history"
                className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 text-xs font-semibold border border-red-200 dark:border-red-900/60 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

        </div>

        {/* Filter / Search Bar */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by date, finding..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Filter:
            </span>
            <button
              onClick={() => setFilterSeverity('all')}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                filterSeverity === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({recordings.length})
            </button>
            <button
              onClick={() => setFilterSeverity('normal')}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                filterSeverity === 'normal'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Normal
            </button>
            <button
              onClick={() => setFilterSeverity('warning')}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                filterSeverity === 'warning'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Findings
            </button>
          </div>

        </div>

        {/* History Table */}
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Average BPM</th>
                <th className="py-3.5 px-4">AI Diagnostic Finding</th>
                <th className="py-3.5 px-4">SpO2</th>
                <th className="py-3.5 px-4">Quality</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium text-slate-700 dark:text-slate-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No recordings match your criteria. Click "Record 15-Second Clip" above to log a session.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    <td className="py-4 px-4 font-mono">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-blue-500" /> {item.date}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> {item.time} ({item.durationSeconds}s clip)
                      </div>
                    </td>

                    <td className="py-4 px-4 font-extrabold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-4 h-4 text-red-500 fill-red-500/20" />
                        <span className="text-base">{item.averageBpm}</span>
                        <span className="text-[10px] text-slate-400 font-normal">BPM</span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] ${
                          item.findingSeverity === 'normal'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {item.findingTitle}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {item.spo2}%
                    </td>

                    <td className="py-4 px-4 text-emerald-600 dark:text-emerald-400 font-semibold">
                      {item.signalQuality}
                    </td>

                    <td className="py-4 px-4 text-right">
                      {/* Prominent "Generate PDF Summary" Button with standard download icon */}
                      <button
                        onClick={() => downloadMedicalPdfReport(item, patient, deviceStatus)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Generate PDF Summary Report</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </section>
  );
};
