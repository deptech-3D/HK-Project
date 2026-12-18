import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Check,
  AlertCircle,
  CheckCircle2,
  Database
} from 'lucide-react';
import { HousekeepingProject } from '../types';
import { parseProjectsFromCsv } from '../utils/projectUtils';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (newProjects: HousekeepingProject[], mode: 'merge' | 'replace') => void;
  existingCount: number;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
  existingCount
}) => {
  const [activeTab, setActiveTab] = useState<'appImport' | 'sheetsGuide'>('appImport');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedItems, setParsedItems] = useState<HousekeepingProject[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessFile = (file: File) => {
    setSelectedFile(file);
    setParseError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text) {
          throw new Error('File kosong atau tidak dapat dibaca.');
        }

        const items = parseProjectsFromCsv(text);
        if (items.length === 0) {
          throw new Error('Tidak ada baris project housekeeping yang valid ditemukan di file CSV tersebut.');
        }

        setParsedItems(items);
      } catch (err: any) {
        setParseError(err.message || 'Gagal memproses file CSV.');
        setParsedItems([]);
      }
    };
    reader.onerror = () => {
      setParseError('Gagal membaca file dari perangkat.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParsedItems([]);
    setParseError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleExecuteImport = () => {
    if (parsedItems.length === 0) return;
    onImport(parsedItems, importMode);
    handleReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-[#0b3b3c] via-[#0f4c4c] to-[#07292a] text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 border border-amber-300/30 rounded-xl">
              <Upload className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-black text-base tracking-tight">Impor Data Project Housekeeping CSV</h3>
              <p className="text-xs text-teal-200">Masukkan jadwal atau program kerja Housekeeping dari Excel / CSV</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-teal-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 px-6 pt-2 bg-slate-50 text-xs font-bold">
          <button
            onClick={() => setActiveTab('appImport')}
            className={`pb-2.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'appImport'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>1. Impor ke Aplikasi HK-PRO</span>
          </button>
          <button
            onClick={() => setActiveTab('sheetsGuide')}
            className={`pb-2.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'sheetsGuide'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>2. Panduan Google Sheets HK</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
          {activeTab === 'appImport' ? (
            <>
              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleProcessFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                    isDragging
                      ? 'border-teal-600 bg-teal-50/50'
                      : 'border-slate-300 hover:border-teal-500 bg-slate-50/50 hover:bg-slate-50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv,text/plain"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center shadow-xs">
                    <FileSpreadsheet className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">
                      Klik untuk memilih file CSV atau seret ke sini
                    </p>
                    <p className="text-slate-500 text-[11px] mt-1">
                      Mendukung format <code>.csv</code> hasil ekspor HK-PRO, Excel, atau Google Sheets
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{selectedFile.name}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {(selectedFile.size / 1024).toFixed(1)} KB &middot; {parsedItems.length} baris project terdeteksi
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleReset}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold px-2 py-1 rounded hover:bg-rose-50 cursor-pointer"
                  >
                    Ganti File
                  </button>
                </div>
              )}

              {parseError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Gagal membaca format CSV</p>
                    <p className="text-[11px] mt-0.5">{parseError}</p>
                  </div>
                </div>
              )}

              {parsedItems.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-slate-800">
                        {parsedItems.length} Project Siap Diimpor
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Data saat ini: {existingCount} project
                    </span>
                  </div>

                  <div className="p-3.5 bg-slate-100 rounded-xl border border-slate-200 space-y-2">
                    <p className="font-bold text-slate-700 text-[11px]">Pilih Metode Impor:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label
                        className={`p-2.5 rounded-lg border flex items-start gap-2.5 cursor-pointer transition ${
                          importMode === 'merge'
                            ? 'bg-teal-50 border-teal-500 text-teal-950 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'merge'}
                          onChange={() => setImportMode('merge')}
                          className="mt-0.5 accent-teal-700"
                        />
                        <div>
                          <p className="font-bold text-xs">Gabungkan (Merge)</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Tambahkan project baru dan perbarui jika ID sudah ada (Rekomendasi).
                          </p>
                        </div>
                      </label>

                      <label
                        className={`p-2.5 rounded-lg border flex items-start gap-2.5 cursor-pointer transition ${
                          importMode === 'replace'
                            ? 'bg-rose-50 border-rose-400 text-rose-900 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="mt-0.5 accent-rose-600"
                        />
                        <div>
                          <p className="font-bold text-xs">Gantikan Semua (Replace)</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Ganti {existingCount} data project saat ini dengan isi CSV ini.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                    <div className="bg-[#0b3b3c] text-white px-3 py-1.5 font-bold text-[11px] flex justify-between items-center">
                      <span>Pratinjau 3 Data Teratas:</span>
                      <span className="text-[10px] text-teal-200 font-normal">Total {parsedItems.length} baris</span>
                    </div>
                    <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto bg-white">
                      {parsedItems.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="p-2.5 flex items-center justify-between gap-3 text-[11px]">
                          <div>
                            <p className="font-bold text-slate-800">{item.projectName}</p>
                            <p className="text-slate-500 text-[10px]">
                              {item.areaCode} &middot; {item.category}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-slate-700 font-semibold block">
                              Target: {item.dueDate || '-'}
                            </span>
                            <span className="text-[10px] text-teal-700 font-medium">{item.picName}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3 text-slate-700 leading-relaxed">
              <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl text-teal-950">
                <p className="font-bold text-xs flex items-center gap-1.5 text-teal-900">
                  <Database className="w-4 h-4 text-teal-700" />
                  <span>Gunakan Spreadsheet Terpisah Khusus Housekeeping:</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Pastikan Anda menggunakan Google Spreadsheet baru yang berbeda dari Spreadsheet Perizinan agar data tidak bercampur.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <ol className="list-decimal pl-5 space-y-2 text-slate-700">
                  <li>Buka Google Spreadsheet khusus HK-PRO pada tab sheet <code>Data_Project_HK</code>.</li>
                  <li>Klik menu <strong>File</strong> &gt; <strong>Impor (Import)</strong> &gt; pilih file CSV Anda.</li>
                  <li>Pilih <strong>"Ganti data pada sheet saat ini"</strong> dengan pemisah otomatis.</li>
                  <li>Kembali ke HK-PRO dan tekan <strong>"Perbarui"</strong> untuk sinkronisasi.</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            Tutup
          </button>

          {activeTab === 'appImport' && (
            <button
              onClick={handleExecuteImport}
              disabled={parsedItems.length === 0}
              className="px-5 py-2 rounded-xl bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              <span>Impor {parsedItems.length > 0 ? `${parsedItems.length} Project` : ''} Sekarang</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
