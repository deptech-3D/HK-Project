import React, { useState, useMemo, useEffect } from 'react';
import {
  Code2,
  FileCode,
  Copy,
  Check,
  Download,
  BookOpen,
  Layers,
  ExternalLink,
  FileSpreadsheet,
  Sparkles,
  FolderOpen,
  ShieldCheck
} from 'lucide-react';
import { CODE_GS_TEMPLATE, INDEX_HTML_TEMPLATE } from '../data/appsScriptTemplates';
import { extractSpreadsheetId, extractDriveFolderId } from '../services/googleSyncService';
import { fetchServerConfig, saveServerConfig } from '../services/serverSyncService';

interface CodeExportViewProps {
  initialSpreadsheetUrl?: string;
  initialDriveFolderId?: string;
}

export const CodeExportView: React.FC<CodeExportViewProps> = ({
  initialSpreadsheetUrl = '',
  initialDriveFolderId = ''
}) => {
  const [subTab, setSubTab] = useState<'codegs' | 'indexhtml' | 'guide' | 'schema'>('codegs');
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  const [customSheetInput, setCustomSheetInput] = useState<string>(() => {
    return (
      localStorage.getItem('hkpro_export_sheet_input') ||
      localStorage.getItem('hkpro_spreadsheet_url') ||
      initialSpreadsheetUrl ||
      ''
    );
  });

  const [customDriveInput, setCustomDriveInput] = useState<string>(() => {
    return (
      localStorage.getItem('hkpro_export_drive_input') ||
      localStorage.getItem('hkpro_drive_folder') ||
      initialDriveFolderId ||
      ''
    );
  });

  useEffect(() => {
    (async () => {
      const cfg = await fetchServerConfig();
      if (cfg) {
        if (cfg.spreadsheetUrl && !localStorage.getItem('hkpro_export_sheet_input')) {
          setCustomSheetInput(cfg.spreadsheetUrl);
        }
        if (cfg.driveFolderId && !localStorage.getItem('hkpro_export_drive_input')) {
          setCustomDriveInput(cfg.driveFolderId);
        }
      }
    })();
  }, []);

  const handleSheetInputChange = (val: string) => {
    setCustomSheetInput(val);
    localStorage.setItem('hkpro_export_sheet_input', val);
    localStorage.setItem('hkpro_spreadsheet_url', val);
    saveServerConfig(undefined, undefined, val);
  };

  const handleDriveInputChange = (val: string) => {
    setCustomDriveInput(val);
    localStorage.setItem('hkpro_export_drive_input', val);
    const cleanId = extractDriveFolderId(val);
    localStorage.setItem('hkpro_drive_folder', cleanId);
    saveServerConfig(undefined, cleanId);
  };

  const activeSpreadsheetId = useMemo(() => {
    if (!customSheetInput.trim()) return '';
    return extractSpreadsheetId(customSheetInput) || customSheetInput.trim();
  }, [customSheetInput]);

  const activeDriveFolderId = useMemo(() => {
    if (!customDriveInput.trim()) return '';
    return extractDriveFolderId(customDriveInput) || customDriveInput.trim();
  }, [customDriveInput]);

  const activeCodeGs = useMemo(() => {
    let code = CODE_GS_TEMPLATE;
    if (activeSpreadsheetId) {
      code = code.replace(
        "SPREADSHEET_ID: 'GANTI_DENGAN_SPREADSHEET_ID_HK_ANDA'",
        `SPREADSHEET_ID: '${activeSpreadsheetId}'`
      );
    }
    if (activeDriveFolderId) {
      code = code.replace(
        "DRIVE_FOLDER_ID: 'GANTI_DENGAN_FOLDER_ID_DRIVE_HK_ANDA'",
        `DRIVE_FOLDER_ID: '${activeDriveFolderId}'`
      );
    }
    return code;
  }, [activeSpreadsheetId, activeDriveFolderId]);

  const handleCopy = (text: string, tabName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTab(tabName);
    setTimeout(() => setCopiedTab(null), 2500);
  };

  const handleDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#062324] via-[#0b3b3c] to-slate-900 text-white rounded-2xl p-6 border border-teal-900 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 border border-amber-300/30 text-xs font-bold">
              <Code2 className="w-3.5 h-3.5" />
              <span>HK-PRO Apps Script Bridge v2.0</span>
            </div>
            <h2 className="text-xl font-black text-white tracking-tight">
              Kode Google Apps Script v2.0 (Jembatan Multi-Sheet &amp; Drive)
            </h2>
            <p className="text-xs text-teal-100 max-w-2xl leading-relaxed">
              Tanpa Google Cloud OAuth. Satu deployment Code.gs v2.0 melayani pengisian otomatis seluruh Google Sheet per modul HK beserta upload foto ke Google Drive dengan format tanggal WITA &amp; Filter Klik aktif.
            </p>
          </div>

          <a
            href="https://script.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition flex items-center gap-2 whitespace-nowrap self-start md:self-auto"
          >
            <span>Buka Google Apps Script</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4 text-xs font-semibold">
          <button
            onClick={() => setSubTab('codegs')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 cursor-pointer ${
              subTab === 'codegs'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-teal-100 hover:bg-white/20'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>1. Code.gs v2.0 (Bridge Engine)</span>
          </button>

          <button
            onClick={() => setSubTab('indexhtml')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 cursor-pointer ${
              subTab === 'indexhtml'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-teal-100 hover:bg-white/20'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>2. Index.html (Portal)</span>
          </button>

          <button
            onClick={() => setSubTab('guide')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 cursor-pointer ${
              subTab === 'guide'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-teal-100 hover:bg-white/20'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>3. Panduan Setup Baru</span>
          </button>

          <button
            onClick={() => setSubTab('schema')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 cursor-pointer ${
              subTab === 'schema'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-teal-100 hover:bg-white/20'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>4. Skema Sheet Data_Project_HK</span>
          </button>
        </div>
      </div>

      {subTab === 'codegs' && (
        <div className="space-y-4">
          <div className="bg-[#0b3b3c] p-5 rounded-2xl border border-teal-800 text-xs shadow-lg space-y-4 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3">
              <div>
                <div className="flex items-center gap-2 text-amber-300 font-bold">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-sm">Masukkan ID Spreadsheet &amp; Folder Drive BARU Khusus HK-PRO:</span>
                </div>
                <p className="text-teal-100 text-xs mt-1">
                  Jangan masukkan ID Spreadsheet Perizinan. Gunakan file Google Sheets &amp; Drive terpisah.
                </p>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 text-emerald-300 border border-white/15 flex items-center gap-1 self-start sm:self-auto">
                <ShieldCheck className="w-3.5 h-3.5" /> Terisolasi
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-1.5 bg-slate-950/60 p-3.5 rounded-xl border border-white/10">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  <span>1. Link / ID Google Spreadsheet HK Baru:</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSheetInput}
                    onChange={(e) => handleSheetInputChange(e.target.value)}
                    placeholder="Tempel link Google Spreadsheet HK baru di sini..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  {customSheetInput && (
                    <button
                      type="button"
                      onClick={() => handleSheetInputChange('')}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 bg-slate-950/60 p-3.5 rounded-xl border border-white/10">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
                  <span>2. Link / ID Folder Google Drive Foto HK Baru:</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customDriveInput}
                    onChange={(e) => handleDriveInputChange(e.target.value)}
                    placeholder="Tempel link Folder Google Drive HK baru di sini..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  {customDriveInput && (
                    <button
                      type="button"
                      onClick={() => handleDriveInputChange('')}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col">
            <div className="bg-slate-900 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <span className="font-mono font-bold text-slate-300">Code.gs v2.0 (HK-PRO Bridge)</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy(activeCodeGs, 'codegs')}
                  className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedTab === 'codegs' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTab === 'codegs' ? 'Tersalin!' : 'Salin Kode'}</span>
                </button>
                <button
                  onClick={() => handleDownload(activeCodeGs, 'HKPRO_Code.gs')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh .gs</span>
                </button>
              </div>
            </div>

            <pre className="p-5 font-mono text-xs text-slate-300 overflow-x-auto max-h-[600px] leading-relaxed">
              <code>{activeCodeGs}</code>
            </pre>
          </div>
        </div>
      )}

      {subTab === 'indexhtml' && (
        <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col">
          <div className="bg-slate-900 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-slate-300">Index.html (HK-PRO)</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(INDEX_HTML_TEMPLATE, 'indexhtml')}
                className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-semibold transition flex items-center gap-1.5 cursor-pointer"
              >
                {copiedTab === 'indexhtml' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedTab === 'indexhtml' ? 'Tersalin!' : 'Salin Kode'}</span>
              </button>
              <button
                onClick={() => handleDownload(INDEX_HTML_TEMPLATE, 'HKPRO_Index.html')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh .html</span>
              </button>
            </div>
          </div>
          <pre className="p-5 font-mono text-xs text-slate-300 overflow-x-auto max-h-[600px] leading-relaxed">
            <code>{INDEX_HTML_TEMPLATE}</code>
          </pre>
        </div>
      )}

      {subTab === 'guide' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs space-y-6 text-slate-800">
          <div className="border-b border-slate-200 pb-4">
            <h3 className="text-xl font-black text-slate-900">
              Panduan Menghubungkan HK-PRO ke Google Sheets Baru (Aman &amp; Terpisah)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Aplikasi HK-PRO sudah berjalan langsung dengan penyimpanan terisolasi. Ikuti langkah ini hanya jika Anda ingin sinkronisasi tambahan ke Google Sheets baru.
            </p>
          </div>
          <ol className="space-y-4 text-xs text-slate-700 list-decimal pl-5 leading-relaxed">
            <li>
              Buat Google Spreadsheet baru melalui <a href="https://sheets.new" target="_blank" rel="noreferrer" className="text-teal-700 underline font-semibold">sheets.new</a> dengan nama misalnya <code>DB_HK_PRO_HOTEL</code>.
            </li>
            <li>
              Buat folder Google Drive baru bernama <code>HKPRO_DOKUMENTASI_PROJECT</code> untuk menyimpan foto Before/After Housekeeping.
            </li>
            <li>
              Di Google Spreadsheet baru tersebut, klik menu <strong>Ekstensi &gt; Apps Script</strong>, hapus kode lama, dan tempel kode dari tab <strong>1. Code.gs</strong>.
            </li>
            <li>
              Jalankan fungsi <code>setupSpreadsheet()</code> satu kali untuk membuat sheet <code>Data_Project_HK</code> dan <code>Users</code> secara otomatis.
            </li>
            <li>
              Jalankan fungsi <code>createDailyTrigger()</code> untuk mengaktifkan pengingat email H-14 harian.
            </li>
            <li>
              Klik <strong>Deploy &gt; New deployment &gt; Web App</strong> (Execute as: Me, Who has access: Anyone), salin URL <code>/exec</code> lalu tempelkan ke menu <strong>Tim &amp; Pengaturan</strong> di HK-PRO.
            </li>
          </ol>
        </div>
      )}

      {subTab === 'schema' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-base text-slate-900">
            Skema Kolom Otomatis Per Modul (Code.gs v2.0 · Zona WITA)
          </h3>
          <p className="text-xs text-slate-600">
            Code.gs v2.0 membekukan Baris 1, menebalkan &amp; mewarnai header, menulis tanggal sebagai objek Date asli berformat <code className="bg-slate-100 px-1 rounded">dd/mm/yyyy</code> zona <code className="bg-slate-100 px-1 rounded">Asia/Makassar</code>, serta mengaktifkan Filter Klik pada seluruh header.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-2.5 px-3">Kolom</th>
                  <th className="py-2.5 px-3">Nama Header</th>
                  <th className="py-2.5 px-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
                <tr><td className="py-2 px-3 font-bold text-teal-700">A</td><td className="py-2 px-3">No</td><td className="py-2 px-3 font-sans">Nomor urut otomatis sesuai pilihan Terlama/Terbaru di Atas</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">B</td><td className="py-2 px-3">Tanggal Mulai</td><td className="py-2 px-3 font-sans">Objek Date asli Google Sheets format dd/mm/yyyy (WITA)</td></tr>
                <tr><td className="py-2 px-3 font-bold text-amber-700">C</td><td className="py-2 px-3">Target Selesai</td><td className="py-2 px-3 font-sans">Objek Date asli Google Sheets format dd/mm/yyyy (WITA)</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">D</td><td className="py-2 px-3">Jam (WITA)</td><td className="py-2 px-3 font-sans">Waktu pembaruan terakhir zona Asia/Makassar</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">E</td><td className="py-2 px-3">Shift</td><td className="py-2 px-3 font-sans">Shift Pagi / Shift Siang / Shift Malam</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">F</td><td className="py-2 px-3">Petugas (PIC)</td><td className="py-2 px-3 font-sans">Supervisor atau leader penanggung jawab</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">G</td><td className="py-2 px-3">Nama Project</td><td className="py-2 px-3 font-sans">Nama pekerjaan / program kerja Housekeeping</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">H</td><td className="py-2 px-3">Area / Kamar</td><td className="py-2 px-3 font-sans">Lantai, nomor kamar, atau zona publik hotel</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">I</td><td className="py-2 px-3">Status / Alarm</td><td className="py-2 px-3 font-sans">Status pengerjaan &amp; pengingat tenggat H-14</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">J</td><td className="py-2 px-3">Progress (%)</td><td className="py-2 px-3 font-sans">Persentase penyelesaian checklist SOP (0%–100%)</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">K</td><td className="py-2 px-3">Checklist SOP</td><td className="py-2 px-3 font-sans">Ringkasan item langkah kerja SOP yang selesai</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">L</td><td className="py-2 px-3">Catatan</td><td className="py-2 px-3 font-sans">Catatan lapangan / temuan QC</td></tr>
                <tr><td className="py-2 px-3 font-bold text-teal-700">M+</td><td className="py-2 px-3">Link Foto Drive (+ Foto Temuan/After)</td><td className="py-2 px-3 font-sans">URL Google Drive foto dokumentasi &amp; temuan QC (untuk modul inspeksi/custom ikut menyertakan Tim/Vendor, Prioritas &amp; Link Foto Temuan)</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
