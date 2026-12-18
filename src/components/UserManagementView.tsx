import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  User,
  Trash2,
  Edit,
  CheckCircle,
  XCircle,
  Mail,
  Shield,
  Eye,
  EyeOff,
  Link2,
  FolderOpen,
  RefreshCw,
  Save,
  ExternalLink,
  CheckCircle2,
  Check,
  HardDrive,
  FileSpreadsheet,
  Cloud,
  AlertTriangle,
  Building2,
  Camera,
  Upload,
  RotateCcw,
  Copy,
  Send,
  Plus,
  X,
  ArrowUp,
  ArrowDown,
  Code2,
  Layers
} from 'lucide-react';
import {
  CodeGsVersionStatus,
  HousekeepingProject,
  SheetSortOrder,
  UserAccount,
  UserRole
} from '../types';
import {
  checkCodeGsVersionViaProxy,
  extractDriveFolderId,
  extractSpreadsheetId,
  syncModuleSheetViaProxy
} from '../services/googleSyncService';
import { uploadFileToServer } from '../services/serverSyncService';
import { useBackOverlay } from '../utils/backNavigation';
import { CODE_GS_TEMPLATE } from '../data/appsScriptTemplates';
import {
  buildModuleSyncPayload,
  DEFAULT_HK_MODULES,
  getAllActiveHkModules,
  getModuleSheetSpec
} from '../utils/projectUtils';

interface UserManagementViewProps {
  users: UserAccount[];
  currentUser: UserAccount;
  projects: HousekeepingProject[];
  onAddUser: (user: Omit<UserAccount, 'id'>) => void;
  onUpdateUser: (id: string, updated: Partial<UserAccount>) => void;
  onDeleteUser: (id: string) => void;
  webAppUrl?: string;
  spreadsheetUrl?: string;
  driveFolderId?: string;
  moduleSheetLinks?: Record<string, string>;
  sheetSortOrder?: SheetSortOrder;
  customModules?: string[];
  propertyName?: string;
  bannerImageUrl?: string;
  onSaveConfig?: (
    webAppUrl: string,
    driveFolderId: string,
    spreadsheetUrl?: string,
    propertyName?: string,
    bannerImageUrl?: string,
    extra?: {
      moduleSheetLinks?: Record<string, string>;
      sheetSortOrder?: SheetSortOrder;
      customModules?: string[];
    }
  ) => Promise<boolean>;
  onSaveModuleLinks?: (
    links: Record<string, string>,
    sortOrder: SheetSortOrder,
    customModules: string[]
  ) => Promise<boolean>;
  onNavigateCodeExport?: () => void;
  isSyncing?: boolean;
  lastSyncedAt?: string | null;
  projectCount?: number;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  users,
  currentUser,
  projects,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  webAppUrl = '',
  spreadsheetUrl = '',
  driveFolderId = '',
  moduleSheetLinks = {},
  sheetSortOrder = 'asc',
  customModules = [],
  propertyName = 'Midtown Hotel Samarinda',
  bannerImageUrl = '',
  onSaveConfig,
  onSaveModuleLinks,
  onNavigateCodeExport
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  useBackOverlay(isModalOpen, () => setIsModalOpen(false));
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Staff');
  const [active, setActive] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [showModalPassword, setShowModalPassword] = useState(false);

  // Code.gs v2.0 Bridge + Drive + Branding State
  const [inputUrl, setInputUrl] = useState(webAppUrl || '');
  const [inputFolder, setInputFolder] = useState(driveFolderId || '');
  const [inputPropertyName, setInputPropertyName] = useState(propertyName || 'Midtown Hotel Samarinda');
  const [inputBannerUrl, setInputBannerUrl] = useState(bannerImageUrl || '');
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const bannerFileRef = useRef<HTMLInputElement>(null);

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configSaveSuccess, setConfigSaveSuccess] = useState(false);
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);

  // Code.gs v2.0 version verification state
  const [isCheckingVersion, setIsCheckingVersion] = useState(false);
  const [versionStatus, setVersionStatus] = useState<CodeGsVersionStatus>({
    checked: false,
    isConnected: false,
    isV2: false,
    version: '-',
    message: ''
  });

  // Per-Module Google Sheets State
  const [draftLinks, setDraftLinks] = useState<Record<string, string>>(moduleSheetLinks || {});
  const [draftSortOrder, setDraftSortOrder] = useState<SheetSortOrder>(sheetSortOrder || 'asc');
  const [draftCustomModules, setDraftCustomModules] = useState<string[]>(customModules || []);
  const [newModuleName, setNewModuleName] = useState('');
  const [isSavingLinks, setIsSavingLinks] = useState(false);
  const [linksSavedNotice, setLinksSavedNotice] = useState<string | null>(null);

  // Single & Batch Sheet Fill State
  const [syncingModuleName, setSyncingModuleName] = useState<string | null>(null);
  const [moduleSyncResult, setModuleSyncResult] = useState<
    Record<string, { success: boolean; message: string; at: string }>
  >({});
  const [batchProgress, setBatchProgress] = useState<{
    running: boolean;
    current: number;
    total: number;
    currentModule: string;
    summary?: string;
  }>({ running: false, current: 0, total: 0, currentModule: '' });

  useEffect(() => {
    setInputUrl(webAppUrl || '');
  }, [webAppUrl]);

  useEffect(() => {
    setInputFolder(driveFolderId || '');
  }, [driveFolderId]);

  useEffect(() => {
    if (propertyName) setInputPropertyName(propertyName);
  }, [propertyName]);

  useEffect(() => {
    setInputBannerUrl(bannerImageUrl || '');
  }, [bannerImageUrl]);

  useEffect(() => {
    setDraftLinks(moduleSheetLinks || {});
  }, [moduleSheetLinks]);

  useEffect(() => {
    setDraftSortOrder(sheetSortOrder || 'asc');
  }, [sheetSortOrder]);

  useEffect(() => {
    setDraftCustomModules(customModules || []);
  }, [customModules]);

  const cleanFolderId = extractDriveFolderId(inputFolder);
  const activeModules = useMemo(
    () => getAllActiveHkModules(projects, draftCustomModules),
    [projects, draftCustomModules]
  );

  const embeddedCodeGsV2 = useMemo(() => {
    let code = CODE_GS_TEMPLATE;
    if (cleanFolderId) {
      code = code.replace(
        "DRIVE_FOLDER_ID: 'GANTI_DENGAN_FOLDER_ID_DRIVE_HK_ANDA'",
        `DRIVE_FOLDER_ID: '${cleanFolderId}'`
      );
    }
    return code;
  }, [cleanFolderId]);

  const handleCopyCodeGsV2 = () => {
    navigator.clipboard.writeText(embeddedCodeGsV2);
    setCopiedCodeGs(true);
    setTimeout(() => setCopiedCodeGs(false), 2500);
  };

  const handleCheckCodeGsVersion = async () => {
    if (!inputUrl.trim()) {
      setVersionStatus({
        checked: true,
        isConnected: false,
        isV2: false,
        version: '-',
        message: 'Masukkan URL Web App Apps Script (/exec) terlebih dahulu.'
      });
      return;
    }
    setIsCheckingVersion(true);
    const res = await checkCodeGsVersionViaProxy(inputUrl.trim());
    setVersionStatus({
      checked: true,
      isConnected: res.isConnected,
      isV2: res.isV2,
      version: res.version,
      capabilities: res.capabilities,
      message: res.message,
      checkedAt: new Date().toLocaleTimeString('id-ID')
    });
    setIsCheckingVersion(false);
  };

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingBanner(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        const uploaded = await uploadFileToServer(file.name, base64Data);
        if (uploaded && uploaded.fileUrl) {
          setInputBannerUrl(uploaded.fileUrl);
        } else {
          setInputBannerUrl(base64Data);
        }
        setIsUploadingBanner(false);
      };
      reader.onerror = () => setIsUploadingBanner(false);
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingBanner(false);
    }
  };

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveConfig) return;

    setIsSavingConfig(true);
    const trimmedUrl = inputUrl.trim();
    const success = await onSaveConfig(
      trimmedUrl,
      cleanFolderId,
      spreadsheetUrl,
      inputPropertyName.trim() || 'Midtown Hotel Samarinda',
      inputBannerUrl.trim(),
      {
        moduleSheetLinks: draftLinks,
        sheetSortOrder: draftSortOrder,
        customModules: draftCustomModules
      }
    );
    setIsSavingConfig(false);
    if (success) {
      setConfigSaveSuccess(true);
      setTimeout(() => setConfigSaveSuccess(false), 3500);
    }
  };

  const handleSaveLinksOnly = async () => {
    setIsSavingLinks(true);
    setLinksSavedNotice(null);
    let ok = true;
    if (onSaveModuleLinks) {
      ok = await onSaveModuleLinks(draftLinks, draftSortOrder, draftCustomModules);
    } else if (onSaveConfig) {
      ok = await onSaveConfig(
        inputUrl.trim(),
        cleanFolderId,
        spreadsheetUrl,
        inputPropertyName.trim() || 'Midtown Hotel Samarinda',
        inputBannerUrl.trim(),
        {
          moduleSheetLinks: draftLinks,
          sheetSortOrder: draftSortOrder,
          customModules: draftCustomModules
        }
      );
    }
    setIsSavingLinks(false);
    if (ok) {
      setLinksSavedNotice('Link Google Sheets & urutan baris tersimpan permanen.');
      setTimeout(() => setLinksSavedNotice(null), 3500);
    }
  };

  const handleSortOrderChange = async (nextOrder: SheetSortOrder) => {
    setDraftSortOrder(nextOrder);
    if (onSaveModuleLinks) {
      await onSaveModuleLinks(draftLinks, nextOrder, draftCustomModules);
    }
  };

  const handleAddCustomModule = async () => {
    const clean = newModuleName.trim();
    if (!clean) return;
    if (activeModules.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setNewModuleName('');
      return;
    }
    const nextCustom = [...draftCustomModules, clean];
    setDraftCustomModules(nextCustom);
    setNewModuleName('');
    if (onSaveModuleLinks) {
      await onSaveModuleLinks(draftLinks, draftSortOrder, nextCustom);
    }
  };

  const handleRemoveCustomModule = async (modName: string) => {
    const nextCustom = draftCustomModules.filter((m) => m !== modName);
    const nextLinks = { ...draftLinks };
    delete nextLinks[modName];
    setDraftCustomModules(nextCustom);
    setDraftLinks(nextLinks);
    if (onSaveModuleLinks) {
      await onSaveModuleLinks(nextLinks, draftSortOrder, nextCustom);
    }
  };

  const handleSyncSingleModule = async (modName: string) => {
    const targetWebApp = inputUrl.trim() || webAppUrl.trim();
    const rawSheet = (draftLinks[modName] || '').trim();
    if (!targetWebApp) {
      setModuleSyncResult((prev) => ({
        ...prev,
        [modName]: {
          success: false,
          message: 'Isi URL Web App Code.gs v2.0 (/exec) terlebih dahulu.',
          at: new Date().toLocaleTimeString('id-ID')
        }
      }));
      return;
    }
    if (!rawSheet) {
      setModuleSyncResult((prev) => ({
        ...prev,
        [modName]: {
          success: false,
          message: 'Link atau ID Spreadsheet modul ini belum diisi.',
          at: new Date().toLocaleTimeString('id-ID')
        }
      }));
      return;
    }

    setSyncingModuleName(modName);
    const payload = buildModuleSyncPayload(
      modName,
      projects,
      rawSheet,
      draftSortOrder,
      cleanFolderId,
      draftCustomModules
    );
    const res = await syncModuleSheetViaProxy(targetWebApp, payload);
    setSyncingModuleName(null);
    setModuleSyncResult((prev) => ({
      ...prev,
      [modName]: {
        success: Boolean(res.success),
        message: res.message || (res.success ? `Terkirim (${res.rowsWritten ?? payload.rows.length} baris)` : 'Gagal'),
        at: res.updatedAtWita || new Date().toLocaleTimeString('id-ID')
      }
    }));
  };

  const handleUpdateDataAll = async () => {
    const targetWebApp = inputUrl.trim() || webAppUrl.trim();
    if (!targetWebApp) {
      setLinksSavedNotice('Isi dan simpan URL Web App Code.gs v2.0 (/exec) terlebih dahulu.');
      return;
    }

    // Simpan dulu link terbaru sebelum eksekusi
    if (onSaveModuleLinks) {
      await onSaveModuleLinks(draftLinks, draftSortOrder, draftCustomModules);
    }

    const targets = activeModules.filter((m) => (draftLinks[m] || '').trim().length >= 10);
    if (targets.length === 0) {
      setLinksSavedNotice('Belum ada kartu modul yang memiliki Link / ID Google Spreadsheet.');
      return;
    }

    setBatchProgress({
      running: true,
      current: 0,
      total: targets.length,
      currentModule: targets[0]
    });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < targets.length; i++) {
      const modName = targets[i];
      setBatchProgress({
        running: true,
        current: i + 1,
        total: targets.length,
        currentModule: modName
      });

      const payload = buildModuleSyncPayload(
        modName,
        projects,
        draftLinks[modName].trim(),
        draftSortOrder,
        cleanFolderId,
        draftCustomModules
      );
      const res = await syncModuleSheetViaProxy(targetWebApp, payload);
      if (res.success) successCount++;
      else failCount++;

      setModuleSyncResult((prev) => ({
        ...prev,
        [modName]: {
          success: Boolean(res.success),
          message: res.message || (res.success ? `${res.rowsWritten ?? payload.rows.length} baris diisi` : 'Gagal'),
          at: res.updatedAtWita || new Date().toLocaleTimeString('id-ID')
        }
      }));
    }

    setBatchProgress({
      running: false,
      current: targets.length,
      total: targets.length,
      currentModule: '',
      summary: `Selesai Update Data All: ${successCount} berhasil${failCount > 0 ? `, ${failCount} gagal` : ''}.`
    });
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAddModal = () => {
    setEditingUserId(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setPassword('');
    setShowModalPassword(false);
    setRole('Staff');
    setActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (user: UserAccount) => {
    setEditingUserId(user.id);
    setUsername(user.username);
    setFullName(user.fullName);
    setEmail(user.email);
    setPassword(user.password || '');
    setShowModalPassword(false);
    setRole(user.role);
    setActive(user.active);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUserId) {
      onUpdateUser(editingUserId, {
        username,
        fullName,
        email,
        password: password || undefined,
        role,
        active
      });
    } else {
      onAddUser({
        username,
        fullName,
        email,
        password: password || '123456',
        role,
        active
      });
    }
    setIsModalOpen(false);
  };

  const linkedModuleCount = activeModules.filter((m) => (draftLinks[m] || '').trim().length >= 10).length;

  return (
    <div className="space-y-6">
      {/* Header Pengaturan */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-100 text-teal-800 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Pengaturan Integrasi Google Sheets &amp; Tim Housekeeping
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bridge Google Apps Script (Code.gs v2.0) tanpa Google Cloud OAuth &middot; Terpisah penuh dari sistem lain
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 text-xs font-bold text-white bg-[#0b3b3c] hover:bg-[#0f4c4c] rounded-xl shadow-xs transition flex items-center gap-2 self-start md:self-auto cursor-pointer whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Anggota Tim</span>
        </button>
      </div>

      {/* Bridge Code.gs v2.0, Drive & Branding Panel */}
      <div className="bg-gradient-to-br from-[#062324] via-[#0b3b3c] to-slate-900 text-white rounded-2xl p-6 border border-teal-900 shadow-lg">
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-white/10 text-amber-300 border border-amber-300/30">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Jembatan Google Apps Script (Code.gs v2.0) &amp; Penyimpanan Foto Drive
                </h3>
                <p className="text-xs text-teal-200 mt-0.5">
                  Satu URL Web App <code className="text-amber-300">/exec</code> &amp; satu Folder Drive melayani seluruh link Google Sheets modul HK di bawah.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyCodeGsV2}
                className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedCodeGs ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCodeGs ? 'Code.gs v2.0 Tersalin!' : 'Salin Code.gs v2.0'}</span>
              </button>
              {onNavigateCodeExport && (
                <button
                  type="button"
                  onClick={onNavigateCodeExport}
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Code2 className="w-3.5 h-3.5 text-teal-300" />
                  <span>Panduan Deploy</span>
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveIntegration} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 1. Web App URL + Check Version */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-emerald-400" />
                    <span>1. URL Web App Apps Script (Code.gs v2.0 /exec)</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleCheckCodeGsVersion}
                    disabled={isCheckingVersion || !inputUrl.trim()}
                    className="text-amber-300 hover:text-amber-200 font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isCheckingVersion ? 'animate-spin' : ''}`} />
                    <span>{isCheckingVersion ? 'Memeriksa...' : 'Cek Versi Code.gs v2.0'}</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-mono"
                />

                {versionStatus.checked ? (
                  <div
                    className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                      versionStatus.isV2
                        ? 'bg-emerald-950/80 border-emerald-700 text-emerald-200'
                        : 'bg-rose-950/80 border-rose-700 text-rose-200'
                    }`}
                  >
                    {versionStatus.isV2 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold">
                        {versionStatus.isV2
                          ? `Terverifikasi Code.gs v${versionStatus.version}`
                          : `Status Versi (${versionStatus.version})`}
                      </span>
                      <span className="mx-1.5 text-white/40">&middot;</span>
                      <span>{versionStatus.message}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-teal-200/80">
                    Klik <strong>Cek Versi Code.gs v2.0</strong> untuk memastikan bridge Apps Script aktif dan bebas error CORS (dikirim via proxy server).
                  </p>
                )}
              </div>

              {/* 2. Drive Folder ID */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-amber-300" />
                    <span>2. Folder Google Drive Foto Project &amp; Temuan HK</span>
                  </label>
                  {cleanFolderId && (
                    <a
                      href={`https://drive.google.com/drive/folders/${cleanFolderId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:text-amber-200 flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      <span>Buka Folder</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={inputFolder}
                    onChange={(e) => setInputFolder(e.target.value)}
                    placeholder="Tempel Link Folder Google Drive HK atau Folder ID..."
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-mono pr-9"
                  />
                  <HardDrive className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>

                <p className="text-[11px] text-teal-200/80">
                  {cleanFolderId ? (
                    <>
                      Folder ID aktif: <code className="text-amber-300 font-mono">{cleanFolderId}</code> &middot; Otomatis disematkan saat klik Salin Code.gs v2.0.
                    </>
                  ) : (
                    'Isi Link/ID Folder Drive agar tombol Salin Code.gs v2.0 otomatis menyematkan Folder ID tujuan foto.'
                  )}
                </p>
              </div>

              {/* 3. Nama Property */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-teal-300" />
                  <span>3. Nama Property / Hotel</span>
                </label>
                <input
                  type="text"
                  value={inputPropertyName}
                  onChange={(e) => setInputPropertyName(e.target.value)}
                  placeholder="Contoh: Midtown Hotel Samarinda"
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
                />
              </div>

              {/* 4. Banner Background */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-amber-300" />
                    <span>4. Gambar Banner Beranda HK-PRO</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={bannerFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleBannerFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => bannerFileRef.current?.click()}
                      disabled={isUploadingBanner}
                      className="text-[11px] px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{isUploadingBanner ? 'Mengunggah...' : 'Upload Foto'}</span>
                    </button>
                    {inputBannerUrl && (
                      <button
                        type="button"
                        onClick={() => setInputBannerUrl('')}
                        className="text-[11px] px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Default</span>
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={inputBannerUrl}
                  onChange={(e) => setInputBannerUrl(e.target.value)}
                  placeholder="Kosongkan untuk foto default Housekeeping..."
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={isSavingConfig}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isSavingConfig ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : configSaveSuccess ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>
                  {isSavingConfig
                    ? 'Menyimpan...'
                    : configSaveSuccess
                    ? 'Pengaturan Bridge Tersimpan!'
                    : 'Simpan Pengaturan Bridge & Property'}
                </span>
              </button>

              <span className="text-xs text-teal-200 tabular-nums">
                {linkedModuleCount}/{activeModules.length} Modul Terhubung &middot; Zona WITA (Asia/Makassar)
              </span>
            </div>
          </form>
        </div>
      </div>

      {/* Per-Module Google Sheets Cards Section (Clean, Zero Large Data Table) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        {/* Top Controls Row */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-slate-900">
              Link Google Sheets Per Modul Housekeeping (Terpisah &amp; Otomatis)
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              Tersimpan permanen &middot; Otomatis bertambah saat modul HK baru ditambahkan ({activeModules.length} Modul) &middot;{' '}
              <span className={versionStatus.isV2 || inputUrl.trim() ? 'text-teal-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {versionStatus.isV2
                  ? 'Code.gs v2.0 Siap Isi Sheet'
                  : inputUrl.trim()
                  ? 'Web App Siap (Klik Cek Versi untuk verifikasi v2.0)'
                  : 'Isi URL Web App Code.gs v2.0 di atas'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Sort Order Toggle */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => handleSortOrderChange('asc')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  draftSortOrder === 'asc'
                    ? 'bg-white text-[#0b3b3c] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Terlama di Atas</span>
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleSortOrderChange('desc')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  draftSortOrder === 'desc'
                    ? 'bg-white text-[#0b3b3c] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Terbaru di Atas</span>
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveLinksOnly}
              disabled={isSavingLinks}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingLinks ? 'Menyimpan...' : 'Simpan Link Sheets'}</span>
            </button>

            <button
              type="button"
              onClick={handleUpdateDataAll}
              disabled={batchProgress.running}
              className="px-4 py-2 rounded-xl bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${batchProgress.running ? 'animate-spin' : ''}`} />
              <span>{batchProgress.running ? 'Memperbarui...' : 'Update Data All'}</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Setiap modul Housekeeping otomatis mendapatkan struktur tab &amp; kolom Google Sheet yang disesuaikan (tanggal <code className="bg-slate-100 px-1 rounded">dd/mm/yyyy</code> zona WITA, header beku baris 1, warna selang-seling, Link Foto Drive, serta <strong>Filter Klik pada Baris Header</strong>). Perubahan data oleh petugas otomatis disinkronkan di background ke Sheet modul terkait.
        </p>

        {/* Batch Progress Indicator */}
        {(batchProgress.running || batchProgress.summary) && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-2 ${
              batchProgress.running
                ? 'bg-teal-50 border-teal-200 text-teal-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="flex items-center justify-between font-semibold tabular-nums">
              <span>
                {batchProgress.running
                  ? `Mengirim (${batchProgress.current}/${batchProgress.total}): ${batchProgress.currentModule}...`
                  : batchProgress.summary}
              </span>
              <span>
                {batchProgress.total > 0
                  ? `${Math.round((batchProgress.current / batchProgress.total) * 100)}%`
                  : ''}
              </span>
            </div>
            {batchProgress.total > 0 && (
              <div className="w-full h-1.5 bg-white rounded-full overflow-hidden border border-teal-200">
                <div
                  className="h-full bg-[#0b3b3c] transition-all duration-300"
                  style={{ width: `${Math.round((batchProgress.current / batchProgress.total) * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}

        {linksSavedNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{linksSavedNotice}</span>
          </div>
        )}

        {/* Add New HK Module Control */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 shrink-0">
            <Layers className="w-4 h-4 text-teal-700" />
            <span>Tambah Modul HK Baru:</span>
          </div>
          <input
            type="text"
            value={newModuleName}
            onChange={(e) => setNewModuleName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomModule();
              }
            }}
            placeholder="Misal: Perawatan Pool & Spa atau Mini Bar & Pantry..."
            className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
          <button
            type="button"
            onClick={handleAddCustomModule}
            disabled={!newModuleName.trim()}
            className="px-3.5 py-2 rounded-lg bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Kartu Modul</span>
          </button>
        </div>

        {/* Module Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeModules.map((modName, index) => {
            const rawVal = draftLinks[modName] || '';
            const extractedId = rawVal.trim() ? extractSpreadsheetId(rawVal.trim()) || rawVal.trim() : '';
            const openUrl = extractedId ? `https://docs.google.com/spreadsheets/d/${extractedId}/edit` : '';
            const isCustom = !DEFAULT_HK_MODULES.includes(modName);
            const spec = getModuleSheetSpec(modName, isCustom);
            const count = projects.filter((p) => (p.category || 'Lainnya') === modName).length;
            const isSendingThis = syncingModuleName === modName;
            const lastRes = moduleSyncResult[modName];

            return (
              <div
                key={modName}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-teal-300 transition space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                        <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
                        <span className="truncate tabular-nums">
                          {index + 1}. {modName}
                        </span>
                      </h4>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {count} Project &middot; {isCustom ? 'Modul Tambahan' : 'Modul Standar HK'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {openUrl ? (
                        <a
                          href={openUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 text-teal-800 border border-slate-200 text-[11px] font-bold flex items-center gap-1 transition whitespace-nowrap shrink-0"
                        >
                          <span>Buka Sheet</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400 px-2 py-1 whitespace-nowrap">
                          Belum ada link
                        </span>
                      )}

                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomModule(modName)}
                          title="Hapus modul tambahan"
                          className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Spreadsheet Link / ID Input + Clear Button */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={rawVal}
                      onChange={(e) =>
                        setDraftLinks((prev) => ({
                          ...prev,
                          [modName]: e.target.value
                        }))
                      }
                      placeholder="Tempel Link Google Spreadsheet atau ID Sheet..."
                      className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraftLinks((prev) => ({
                          ...prev,
                          [modName]: ''
                        }))
                      }
                      disabled={!rawVal}
                      title="Kosongkan link modul ini"
                      className="p-2 rounded-lg bg-white border border-slate-300 text-slate-500 hover:text-rose-600 hover:border-rose-300 transition cursor-pointer disabled:opacity-35"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tab & Columns Summary */}
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {spec.summaryText}
                  </p>
                </div>

                {/* Card Footer: ID + Isi Sheet Button + Status */}
                <div className="space-y-1.5 pt-1 border-t border-slate-200/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-teal-800 truncate tabular-nums">
                      {extractedId ? `ID: ${extractedId.slice(0, 22)}${extractedId.length > 22 ? '...' : ''}` : 'ID: -'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleSyncSingleModule(modName)}
                      disabled={isSendingThis || batchProgress.running || !extractedId}
                      className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
                    >
                      {isSendingThis ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Send className="w-3 h-3" />
                      )}
                      <span>{isSendingThis ? 'Mengisi...' : 'Isi Sheet'}</span>
                    </button>
                  </div>

                  {lastRes && (
                    <div
                      className={`text-[11px] leading-tight ${
                        lastRes.success ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {lastRes.message} &middot; {lastRes.at}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Role Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200">
          <div className="flex items-center gap-2 font-bold text-teal-950 text-sm mb-2">
            <ShieldCheck className="w-4 h-4 text-teal-700" />
            <span>Role: ADMIN (Executive Housekeeper)</span>
          </div>
          <ul className="text-xs text-teal-900 space-y-1 list-disc list-inside">
            <li>Melihat seluruh jadwal, progres, dan statistik Housekeeping Project.</li>
            <li>Membuat, mengedit, melakukan QC akhir, dan menghapus project.</li>
            <li>Mengelola akun tim, link Google Sheets per modul, dan folder Drive foto HK.</li>
            <li>Menjalankan Update Data All &amp; simulasi pengingat H-14.</li>
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm mb-2">
            <User className="w-4 h-4 text-slate-600" />
            <span>Role: STAFF (Floor Supervisor / Houseman Leader)</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
            <li>Melihat daftar project, tenggat waktu, dan checklist SOP area kerja.</li>
            <li>Memperbarui progres harian &amp; checklist (auto-sync senyap ke Google Sheet modul).</li>
            <li>Mengunggah foto dokumentasi &amp; temuan QC ke folder Drive HK.</li>
            <li>Tidak dapat menghapus project atau mengubah pengaturan link integrasi.</li>
          </ul>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">Daftar Akun Tim Housekeeping ({users.length})</h3>
          <span className="text-xs text-slate-500">Kontrol Akses Peran</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs md:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Pengguna</th>
                <th className="py-3 px-6">Username</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Password</th>
                <th className="py-3 px-6">Peran</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isCurrent = u.id === currentUser.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6">
                      <div className="font-bold text-slate-900">
                        {u.fullName}
                        {isCurrent && <span className="text-xs text-teal-700 font-semibold ml-1.5">&middot; Anda</span>}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">{u.id}</span>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-700">{u.username}</td>
                    <td className="py-3.5 px-6 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-xs">
                      <div className="flex items-center gap-2">
                        <span>{revealedIds.has(u.id) ? u.password : '••••••••'}</span>
                        <button
                          type="button"
                          onClick={() => toggleReveal(u.id)}
                          className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
                        >
                          {revealedIds.has(u.id) ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-xs font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-teal-700" />
                        <span>{u.role}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-6">
                      {u.active ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium text-xs">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-medium text-xs">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Nonaktif</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg transition cursor-pointer"
                          title="Edit Pengguna"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {!isCurrent && (
                          <button
                            onClick={() => onDeleteUser(u.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Hapus Pengguna"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-teal-700" />
              <span>{editingUserId ? 'Edit Akun Tim HK' : 'Tambah Akun Tim Housekeeping'}</span>
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Jabatan
                </label>
                <input
                  type="text"
                  required
                  placeholder="Mis: Rina Kusuma (Floor Supervisor)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username (Login)</label>
                <input
                  type="text"
                  required
                  placeholder="Mis: spv.rina"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Notifikasi</label>
                <input
                  type="email"
                  required
                  placeholder="hk.spv@midtownhotel.co.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required={!editingUserId}
                    placeholder={editingUserId ? 'Kosongkan jika tidak diubah' : 'Minimal 4 karakter'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none pr-8 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(!showModalPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showModalPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Peran (Role)</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none bg-white"
                  >
                    <option value="Staff">Staff (Supervisor / Leader)</option>
                    <option value="Admin">Admin (Exec. Housekeeper)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Akun</label>
                  <select
                    value={active ? '1' : '0'}
                    onChange={(e) => setActive(e.target.value === '1')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none bg-white"
                  >
                    <option value="1">Aktif</option>
                    <option value="0">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white rounded-lg transition font-bold shadow-xs cursor-pointer"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
