import React, { useState } from 'react';
import {
  X,
  Link,
  Database,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Upload,
  Zap,
  FolderPlus
} from 'lucide-react';
import {
  testGoogleAppsScriptConnection,
  extractDriveFolderId
} from '../services/googleSyncService';
import { HousekeepingProject } from '../types';
import { parseProjectsFromCsv } from '../utils/projectUtils';

interface GoogleSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  webAppUrl: string;
  driveFolderId?: string;
  onSaveUrl: (url: string) => Promise<void>;
  onSaveDriveFolder?: (folderId: string) => void;
  onManualImport: (importedProjects: HousekeepingProject[]) => void;
}

export const GoogleSyncModal: React.FC<GoogleSyncModalProps> = ({
  isOpen,
  onClose,
  webAppUrl,
  driveFolderId = '',
  onSaveUrl,
  onSaveDriveFolder,
  onManualImport
}) => {
  const [urlInput, setUrlInput] = useState(webAppUrl);
  const [folderInput, setFolderInput] = useState(driveFolderId);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; rowCount?: number } | null>(null);
  const [activeTab, setActiveTab] = useState<'url' | 'quickImport'>('url');
  const [pasteData, setPasteData] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setTestResult(null);

    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      setTestResult({
        success: false,
        message: 'Mohon masukkan URL Google Apps Script Web App atau Google Spreadsheet HK baru.'
      });
      setTesting(false);
      return;
    }

    const res = await testGoogleAppsScriptConnection(cleanUrl);
    setTestResult(res);
    setTesting(false);

    if (res.success) {
      await onSaveUrl(cleanUrl);
      if (onSaveDriveFolder && folderInput) {
        onSaveDriveFolder(folderInput.trim());
      }
    }
  };

  const handleQuickImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setImportStatus(null);

    try {
      let parsed: HousekeepingProject[] = [];
      const trimmed = pasteData.trim();

      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const json = JSON.parse(trimmed);
        parsed = Array.isArray(json) ? json : [json];
      } else {
        parsed = parseProjectsFromCsv(trimmed);
      }

      if (parsed.length === 0) {
        setImportStatus('Data tidak dapat dibaca. Pastikan format tabel atau JSON sudah benar.');
        return;
      }

      onManualImport(parsed);
      setImportStatus(`Berhasil mengimpor ${parsed.length} data project housekeeping!`);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setImportStatus(`Gagal memproses data: ${err.message}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden my-8 flex flex-col max-h-[92vh]">
        <div className="px-6 py-5 bg-gradient-to-r from-[#0b3b3c] via-[#0f4c4c] to-[#07292a] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 border border-amber-300/30 rounded-xl">
              <Database className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-base tracking-tight text-white">
                Koneksi Google Sheets HK-PRO (Terpisah)
              </h2>
              <p className="text-xs text-teal-200">
                Gunakan Spreadsheet &amp; Drive baru khusus Housekeeping agar tidak menimpa data Perizinan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-teal-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2">
          <button
            onClick={() => setActiveTab('url')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'url'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Link className="w-4 h-4" />
            <span>Sambungkan URL Web App HK</span>
          </button>

          <button
            onClick={() => setActiveTab('quickImport')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'quickImport'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Tempel / Import Data Project</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs md:text-sm">
          {activeTab === 'url' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-teal-950 text-xs leading-relaxed space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-teal-900">
                  <ShieldCheck className="w-4 h-4 text-teal-700 flex-shrink-0" />
                  <span>Isolasi Data Aman dari Aplikasi Perizinan</span>
                </div>
                <p>
                  Seluruh link Google Apps Script, Spreadsheet, dan Google Drive dari aplikasi Perizinan sebelumnya sudah diputus. Jika Anda ingin menyinkronkan project Housekeeping ke cloud, buatlah Google Spreadsheet &amp; Folder Drive baru menggunakan kode di menu <strong>Kode &amp; Panduan</strong>.
                </p>
              </div>

              <form onSubmit={handleTestAndSave} className="space-y-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    URL Web App Apps Script HK-PRO ATAU Link Spreadsheet Baru:
                  </label>
                  <input
                    type="url"
                    required
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec atau Link Google Spreadsheet baru"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none font-mono text-xs"
                  />
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                      <FolderPlus className="w-4 h-4 text-teal-700" />
                      <span>Folder Google Drive Foto Before/After HK:</span>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={folderInput}
                      onChange={(e) => setFolderInput(e.target.value)}
                      placeholder="Masukkan Link Folder Google Drive HK baru atau Folder ID..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = extractDriveFolderId(folderInput);
                        setFolderInput(clean);
                        if (onSaveDriveFolder) onSaveDriveFolder(clean);
                      }}
                      className="px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      Simpan Folder
                    </button>
                  </div>
                </div>

                {testResult && (
                  <div
                    className={`p-4 rounded-xl border flex items-start gap-2.5 text-xs ${
                      testResult.success
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-rose-50 border-rose-300 text-rose-900'
                    }`}
                  >
                    {testResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold">{testResult.success ? 'Koneksi Berhasil!' : 'Gagal Menghubungkan'}</p>
                      <p className="mt-0.5">{testResult.message}</p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={testing}
                    className="px-6 py-2.5 rounded-xl bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {testing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Menguji &amp; Menyinkronkan...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-amber-300" />
                        <span>Uji Koneksi &amp; Sinkronkan Data</span>
                      </>
                    )}
                  </button>

                  {webAppUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setUrlInput('');
                        onSaveUrl('');
                        setTestResult(null);
                      }}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      Putuskan Sambungan
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {activeTab === 'quickImport' && (
            <form onSubmit={handleQuickImportSubmit} className="space-y-4">
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 leading-relaxed">
                <strong>Cara Cepat:</strong> Tempel baris data CSV/Tab dari sheet <code>Data_Project_HK</code> atau JSON ke kotak di bawah.
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Tempelkan Baris Data Project Housekeeping:
                </label>
                <textarea
                  rows={6}
                  required
                  value={pasteData}
                  onChange={(e) => setPasteData(e.target.value)}
                  placeholder="Contoh: Salin baris dari sheet Data_Project_HK lalu Paste di sini..."
                  className="w-full p-3 font-mono text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              {importStatus && (
                <div className="p-3 rounded-xl bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800">
                  {importStatus}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0b3b3c] hover:bg-[#0f4c4c] rounded-lg shadow-xs cursor-pointer"
                >
                  Terapkan ke HK-PRO
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
