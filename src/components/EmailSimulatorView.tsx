import React, { useState } from 'react';
import {
  Play,
  Mail,
  Terminal,
  Clock
} from 'lucide-react';
import { HousekeepingProject, ProjectNotificationLog } from '../types';
import {
  calculateRemainingDays,
  generateProjectEmailHtmlTemplate,
  getHumanDuration,
  PROJECT_ALERT_DAYS
} from '../utils/projectUtils';

interface EmailSimulatorViewProps {
  projects: HousekeepingProject[];
  adminEmail: string;
  onUpdateProjects: (updated: HousekeepingProject[]) => void;
}

export const EmailSimulatorView: React.FC<EmailSimulatorViewProps> = ({
  projects,
  adminEmail,
  onUpdateProjects
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [sentNotifications, setSentNotifications] = useState<ProjectNotificationLog[]>([]);
  const [selectedPreview, setSelectedPreview] = useState<ProjectNotificationLog | null>(null);

  const runSimulation = () => {
    setIsRunning(true);
    setLogs([]);
    const newLogs: string[] = [];
    const notifications: ProjectNotificationLog[] = [];
    const updatedProjects = [...projects];

    const addLog = (msg: string) => {
      newLogs.push(`[${new Date().toLocaleTimeString('id-ID')}] ${msg}`);
      setLogs([...newLogs]);
    };

    addLog('🚀 Memulai eksekusi fungsi: sendProjectReminder()...');
    addLog(`📅 Tanggal pemeriksaan sistem: ${new Date().toISOString().slice(0, 10)}`);
    addLog(`📋 Membaca data [Data_Project_HK]: ${projects.length} project...`);

    setTimeout(() => {
      let matchedCount = 0;

      projects.forEach((item, index) => {
        const days = calculateRemainingDays(item.dueDate);

        if (item.status === 'Selesai') {
          addLog(`⏩ [Lewati] #${item.id} - ${item.projectName}: Status 'Selesai & Lulus QC'.`);
          return;
        }

        if (days <= PROJECT_ALERT_DAYS) {
          matchedCount++;
          const isOverdue = days < 0;
          const dur = getHumanDuration(item.dueDate);
          const statusDesc = isOverdue
            ? `TERLAMBAT (${Math.abs(days) >= 30 ? dur.fullText : `${Math.abs(days)} Hari`})`
            : `Sisa ${days} hari (Ambang batas H-${PROJECT_ALERT_DAYS} terpenuhi)`;

          addLog(`⚠️ [DITEMUKAN] #${item.id} - ${item.projectName} (${item.areaCode}): ${statusDesc}.`);
          addLog(`   &bull; Penerima: ${item.picEmail} (${item.picName}) · Progress ${item.progressPercent}%`);
          addLog(`   &bull; Tembusan (CC): ${adminEmail}`);

          const { subject, body } = generateProjectEmailHtmlTemplate(item, days, adminEmail);

          const logItem: ProjectNotificationLog = {
            id: `notif-${Date.now()}-${index}`,
            projectId: item.id,
            projectName: item.projectName,
            areaCode: item.areaCode,
            picName: item.picName,
            picEmail: item.picEmail,
            adminEmail,
            daysRemaining: days,
            dueDate: item.dueDate,
            sentAt: new Date().toLocaleString('id-ID'),
            status: 'Terkirim',
            htmlSubject: subject,
            htmlBody: body
          };

          notifications.push(logItem);

          const idx = updatedProjects.findIndex((p) => p.id === item.id);
          if (idx !== -1) {
            updatedProjects[idx] = {
              ...updatedProjects[idx],
              lastNotifSent: new Date().toISOString().slice(0, 16).replace('T', ' ')
            };
          }

          addLog('   &bull; GmailApp.sendEmail() -> BERHASIL TERKIRIM.');
        } else {
          addLog(`✅ [Aman] #${item.id} - ${item.projectName}: Sisa ${days} hari (> ${PROJECT_ALERT_DAYS} hari).`);
        }
      });

      addLog('✨ Eksekusi Time-driven Trigger selesai.');
      addLog(`📊 Ringkasan: Total ${matchedCount} email pengingat H-${PROJECT_ALERT_DAYS} diproses.`);

      setSentNotifications(notifications);
      if (notifications.length > 0) {
        setSelectedPreview(notifications[0]);
      }
      onUpdateProjects(updatedProjects);
      setIsRunning(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0b3b3c] text-white rounded-2xl p-6 border border-teal-900 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 border border-amber-300/30 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              <span>Pengingat Jadwal Otomatis H-{PROJECT_ALERT_DAYS} (GmailApp Engine)</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Simulasi Pengingat Project Housekeeping H-{PROJECT_ALERT_DAYS}
            </h2>
            <p className="text-xs text-teal-100 leading-relaxed">
              Sistem memeriksa target penyelesaian seluruh project Housekeeping setiap pagi. Jika sisa waktu &le; {PROJECT_ALERT_DAYS} hari dan status belum "Selesai", email pengingat otomatis dikirim ke Supervisor/PIC terkait dan ditembuskan ke Executive Housekeeper.
            </p>
          </div>

          <button
            onClick={runSimulation}
            disabled={isRunning}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                <span>Menjalankan Trigger...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Jalankan Simulasi Pengingat</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-teal-200">
          <div>
            <span className="text-teal-300">Ambang Batas:</span>{' '}
            <strong className="text-amber-300">H-{PROJECT_ALERT_DAYS} ({PROJECT_ALERT_DAYS} Hari)</strong>
          </div>
          <div>
            <span className="text-teal-300">Email Admin (CC):</span>{' '}
            <strong className="text-white">{adminEmail}</strong>
          </div>
          <div>
            <span className="text-teal-300">Jadwal Otomatis:</span>{' '}
            <strong className="text-emerald-300">Setiap Hari Pukul 07:00 WIB</strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-lg flex flex-col h-[560px]">
            <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="font-mono font-bold text-slate-200">Execution Log</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                {logs.length} baris log
              </span>
            </div>

            <div className="p-4 font-mono text-xs text-slate-300 overflow-y-auto flex-1 space-y-1.5 leading-relaxed bg-slate-950 select-text">
              {logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 space-y-2">
                  <Play className="w-8 h-8 opacity-40" />
                  <p>
                    Klik tombol <strong>"Jalankan Simulasi Pengingat"</strong> untuk melihat pratinjau notifikasi project yang mendekati tenggat.
                  </p>
                </div>
              ) : (
                logs.map((line, idx) => (
                  <div
                    key={idx}
                    className={`break-words ${
                      line.includes('[DITEMUKAN]')
                        ? 'text-amber-300 font-bold bg-amber-500/10 px-1 py-0.5 rounded'
                        : line.includes('BERHASIL')
                        ? 'text-emerald-400 font-semibold'
                        : line.includes('🚀') || line.includes('✨')
                        ? 'text-teal-300 font-bold'
                        : 'text-slate-400'
                    }`}
                    dangerouslySetInnerHTML={{ __html: line }}
                  />
                ))
              )}
            </div>
          </div>

          {sentNotifications.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2">
                Email Terkirim ({sentNotifications.length})
              </h3>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {sentNotifications.map((notif) => (
                  <button
                    key={notif.id}
                    onClick={() => setSelectedPreview(notif)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs transition flex items-center justify-between cursor-pointer ${
                      selectedPreview?.id === notif.id
                        ? 'bg-teal-50 border-teal-500 text-teal-950 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="truncate mr-2">
                      <p className="truncate">{notif.projectName}</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        {notif.areaCode} &middot; Ke: {notif.picEmail}
                      </p>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold flex-shrink-0 tabular-nums">
                      {notif.daysRemaining < 0 ? `${Math.abs(notif.daysRemaining)} hr lalu` : `H-${notif.daysRemaining}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden flex flex-col h-[560px]">
            <div className="bg-slate-100 px-5 py-3.5 border-b border-slate-200 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-teal-700" />
                  <span>Pratinjau Email Pengingat Project H-{PROJECT_ALERT_DAYS}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Siap Dikirim
                </span>
              </div>
              {selectedPreview ? (
                <div className="pt-2 text-[11px] space-y-0.5 text-slate-600">
                  <div>
                    <strong className="text-slate-700">Subjek:</strong> {selectedPreview.htmlSubject}
                  </div>
                  <div>
                    <strong className="text-slate-700">Kepada:</strong> {selectedPreview.picName} &lt;{selectedPreview.picEmail}&gt;
                  </div>
                  <div>
                    <strong className="text-slate-700">Tembusan (CC):</strong> {selectedPreview.adminEmail}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">Belum ada email dipilih untuk pratinjau.</p>
              )}
            </div>

            <div className="flex-1 p-4 overflow-y-auto bg-slate-50">
              {selectedPreview ? (
                <div
                  className="bg-white rounded-xl shadow-xs border border-slate-200"
                  dangerouslySetInnerHTML={{ __html: selectedPreview.htmlBody }}
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-8 space-y-3">
                  <Mail className="w-12 h-12 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">Pratinjau Email Belum Tersedia</p>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Tekan tombol "Jalankan Simulasi Pengingat" di sebelah kiri untuk melihat template email pengingat project Housekeeping.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
