import React, { useState, useEffect } from 'react';
import {
  X,
  ClipboardList,
  Check,
  FolderPlus,
  ExternalLink,
  Loader2,
  FolderCheck,
  Globe,
  Settings,
  Plus,
  Trash2,
  ListChecks,
  CheckSquare,
  Square,
  Sparkles
} from 'lucide-react';
import {
  HousekeepingProject,
  ProjectCategory,
  ProjectChecklistItem,
  ProjectPriority,
  ProjectStatus
} from '../types';
import { HOUSEKEEPING_PROJECT_TEMPLATES, HousekeepingTemplate } from '../data/initialData';
import { uploadFileToGoogleDrive, extractDriveFolderId } from '../services/googleSyncService';
import { uploadFileToServer } from '../services/serverSyncService';
import { normalizeDateToISO, computeChecklistProgress } from '../utils/projectUtils';

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (projectData: Partial<HousekeepingProject>, fileData?: { name: string; size: string; base64: string }) => void;
  editProject?: HousekeepingProject | null;
  templatePrefill?: HousekeepingTemplate | null;
  availableModules?: string[];
  webAppUrl?: string;
  driveFolderId?: string;
  onSaveDriveFolderId?: (folderId: string) => void;
  isAdmin?: boolean;
}

const DEFAULT_CATEGORIES: ProjectCategory[] = [
  'Deep Cleaning Kamar',
  'Public Area & Marble',
  'Carpet & Upholstery',
  'Linen & Curtain',
  'Pest Control & Sanitasi',
  'Renovasi & FF&E',
  'Lainnya'
];

export const ProjectModal: React.FC<ProjectModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editProject,
  templatePrefill,
  availableModules,
  webAppUrl = '',
  driveFolderId = '',
  onSaveDriveFolderId,
  isAdmin = true
}) => {
  const categories = availableModules && availableModules.length > 0 ? availableModules : DEFAULT_CATEGORIES;
  const [projectName, setProjectName] = useState('');
  const [areaCode, setAreaCode] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Deep Cleaning Kamar');
  const [teamOrVendor, setTeamOrVendor] = useState('');
  const [shift, setShift] = useState<string>('Shift Pagi');
  const [priority, setPriority] = useState<ProjectPriority>('Sedang');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [picName, setPicName] = useState('');
  const [picEmail, setPicEmail] = useState('');
  const [afterFileUrl, setAfterFileUrl] = useState('');
  const [afterSelectedFile, setAfterSelectedFile] = useState<File | null>(null);
  const [afterFileBase64, setAfterFileBase64] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Belum Dikerjakan');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [checklist, setChecklist] = useState<ProjectChecklistItem[]>([]);
  const [newChecklistLabel, setNewChecklistLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string>('');
  const [customFolderId, setCustomFolderId] = useState(driveFolderId);
  const [showFolderSettings, setShowFolderSettings] = useState(false);

  const applyTemplate = (tpl: HousekeepingTemplate) => {
    setProjectName(tpl.title);
    setAreaCode(tpl.defaultArea);
    setCategory(tpl.category);
    setTeamOrVendor(tpl.defaultTeam);
    setPriority(tpl.priority);
    setNotes(tpl.description);
    const items: ProjectChecklistItem[] = tpl.checklistLabels.map((lbl, idx) => ({
      id: `chk-${Date.now()}-${idx}`,
      label: lbl,
      done: false
    }));
    setChecklist(items);
    setProgressPercent(0);
    setStatus('Belum Dikerjakan');
  };

  useEffect(() => {
    if (editProject) {
      setProjectName(editProject.projectName || '');
      setAreaCode(editProject.areaCode || '');
      setCategory(editProject.category || 'Deep Cleaning Kamar');
      setTeamOrVendor(editProject.teamOrVendor || '');
      setShift(editProject.shift || 'Shift Pagi');
      setPriority(editProject.priority || 'Sedang');
      setStartDate(normalizeDateToISO(editProject.startDate || ''));
      setDueDate(normalizeDateToISO(editProject.dueDate || ''));
      setPicName(editProject.picName || '');
      setPicEmail(editProject.picEmail || '');
      setStatus(editProject.status || 'Belum Dikerjakan');
      const existingChecklist = editProject.checklist || [];
      setChecklist(existingChecklist);
      setProgressPercent(
        existingChecklist.length > 0
          ? computeChecklistProgress(existingChecklist, editProject.progressPercent || 0)
          : editProject.progressPercent || 0
      );
      setNotes(editProject.notes || '');
      setFileUrl(editProject.fileUrl || '');
      setAfterFileUrl(editProject.afterFileUrl || '');
      setAfterSelectedFile(null);
      setAfterFileBase64('');
      setFileName(editProject.fileName || '');
      setSelectedFile(null);
      setFileBase64('');
      setImagePreview(null);
    } else {
      const todayIso = new Date().toISOString().slice(0, 10);
      const nextTwoWeeks = new Date();
      nextTwoWeeks.setDate(nextTwoWeeks.getDate() + 14);
      setStartDate(todayIso);
      setDueDate(nextTwoWeeks.toISOString().slice(0, 10));
      setPicName('Floor Supervisor Housekeeping');
      setPicEmail('hk.spv@midtownhotel.co.id');
      setShift('Shift Pagi');
      setFileUrl('');
      setAfterFileUrl('');
      setAfterSelectedFile(null);
      setAfterFileBase64('');
      setFileName('');
      setSelectedFile(null);
      setFileBase64('');
      setImagePreview(null);

      if (templatePrefill) {
        applyTemplate(templatePrefill);
      } else {
        setProjectName('');
        setAreaCode('');
        setCategory('Deep Cleaning Kamar');
        setTeamOrVendor('Tim Room Attendant & Houseman');
        setPriority('Sedang');
        setStatus('Belum Dikerjakan');
        setChecklist([]);
        setProgressPercent(0);
        setNotes('');
      }
    }
    setNewChecklistLabel('');
    setCustomFolderId(driveFolderId);
    setShowFolderSettings(false);
  }, [editProject, templatePrefill, isOpen, driveFolderId]);

  if (!isOpen) return null;

  const handleToggleChecklist = (id: string) => {
    const nextList = checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
    setChecklist(nextList);
    const pct = computeChecklistProgress(nextList, progressPercent);
    setProgressPercent(pct);
    if (pct === 100 && status === 'Belum Dikerjakan') {
      setStatus('Menunggu QC');
    } else if (pct > 0 && pct < 100 && status === 'Belum Dikerjakan') {
      setStatus('Dalam Proses');
    }
  };

  const handleAddChecklistItem = () => {
    const trimmed = newChecklistLabel.trim();
    if (!trimmed) return;
    const nextList = [
      ...checklist,
      { id: `chk-${Date.now()}`, label: trimmed, done: false }
    ];
    setChecklist(nextList);
    setProgressPercent(computeChecklistProgress(nextList, progressPercent));
    setNewChecklistLabel('');
  };

  const handleRemoveChecklistItem = (id: string) => {
    const nextList = checklist.filter((c) => c.id !== id);
    setChecklist(nextList);
    if (nextList.length > 0) {
      setProgressPercent(computeChecklistProgress(nextList, 0));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        setImagePreview(URL.createObjectURL(file));
      } else {
        setImagePreview(null);
      }

      const reader = new FileReader();
      reader.onload = (evt) => {
        setFileBase64(evt.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAfterFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAfterSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (evt) => {
        setAfterFileBase64(evt.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setUploadStatusText('Menyimpan data project housekeeping...');

    let finalFileUrl = fileUrl;
    let finalAfterFileUrl = afterFileUrl;
    let finalFileName = selectedFile ? selectedFile.name : fileName;

    const activeFolder = customFolderId ? extractDriveFolderId(customFolderId) : driveFolderId;
    if (isAdmin && customFolderId && onSaveDriveFolderId && customFolderId !== driveFolderId) {
      onSaveDriveFolderId(activeFolder);
    }

    if (selectedFile && fileBase64) {
      setUploadStatusText('Mengunggah dokumentasi foto...');

      if (webAppUrl && webAppUrl.startsWith('http')) {
        try {
          const driveRes = await uploadFileToGoogleDrive(
            webAppUrl,
            fileBase64,
            selectedFile.name,
            selectedFile.type,
            activeFolder
          );
          if (driveRes.success && driveRes.fileUrl) {
            finalFileUrl = driveRes.fileUrl;
            finalFileName = driveRes.fileName || selectedFile.name;
          }
        } catch (err) {
          console.warn('Drive upload fallback to server:', err);
        }
      }

      if (!finalFileUrl || finalFileUrl.includes('mock-')) {
        setUploadStatusText('Menyimpan foto ke server lokal HK-PRO...');
        try {
          const srvRes = await uploadFileToServer(selectedFile.name, fileBase64);
          if (srvRes?.fileUrl) {
            finalFileUrl = srvRes.fileUrl;
            finalFileName = srvRes.fileName;
          }
        } catch {
          // ignore
        }
      }
    }

    if (afterSelectedFile && afterFileBase64) {
      setUploadStatusText('Mengunggah foto After / Temuan QC...');
      if (webAppUrl && webAppUrl.startsWith('http')) {
        try {
          const driveRes = await uploadFileToGoogleDrive(
            webAppUrl,
            afterFileBase64,
            `AFTER_${afterSelectedFile.name}`,
            afterSelectedFile.type,
            activeFolder
          );
          if (driveRes.success && driveRes.fileUrl) {
            finalAfterFileUrl = driveRes.fileUrl;
          }
        } catch {}
      }
      if (!finalAfterFileUrl) {
        try {
          const srvRes = await uploadFileToServer(`after_${afterSelectedFile.name}`, afterFileBase64);
          if (srvRes?.fileUrl) finalAfterFileUrl = srvRes.fileUrl;
        } catch {}
      }
    }

    const computedProgress = status === 'Selesai'
      ? 100
      : checklist.length > 0
      ? computeChecklistProgress(checklist, progressPercent)
      : progressPercent;

    const payload: Partial<HousekeepingProject> = {
      id: editProject ? editProject.id : undefined,
      projectName,
      areaCode,
      category,
      teamOrVendor,
      shift,
      priority,
      startDate,
      dueDate,
      picName,
      picEmail,
      status,
      progressPercent: computedProgress,
      checklist,
      notes,
      fileUrl: finalFileUrl,
      afterFileUrl: finalAfterFileUrl,
      fileName: finalFileName
    };

    const filePayload = selectedFile
      ? {
          name: finalFileName,
          size: `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`,
          base64: fileBase64
        }
      : undefined;

    onSave(payload, filePayload);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8 border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0b3b3c] via-[#0f4c4c] to-[#07292a] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 border border-amber-300/30 rounded-xl">
              <ClipboardList className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-white tracking-tight">
                {editProject ? 'Edit Project Housekeeping' : 'Buat Project Housekeeping Baru'}
              </h2>
              <p className="text-xs text-teal-200">
                Jadwal, Checklist SOP &amp; Foto Dokumentasi Before/After
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-teal-200 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs md:text-sm">
          {/* Quick Template Selector when adding new */}
          {!editProject && (
            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-teal-900 text-xs">
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                <span>Isi Cepat dari Template SOP Housekeeping (Opsional):</span>
              </div>
              <select
                value=""
                onChange={(e) => {
                  const found = HOUSEKEEPING_PROJECT_TEMPLATES.find((t) => t.id === e.target.value);
                  if (found) applyTemplate(found);
                }}
                className="w-full px-3 py-2 rounded-lg border border-teal-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">-- Pilih Template Program Kerja Housekeeping --</option>
                {HOUSEKEEPING_PROJECT_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.title} ({tpl.category} · {tpl.recommendedCycle})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Row 1: Nama Project */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nama Project / Pekerjaan Housekeeping <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Contoh: Deep Cleaning & Descaling Kamar Lantai 3"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
            />
          </div>

          {/* Row 2: Area & Kategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Area / Zona / Nomor Kamar <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={areaCode}
                onChange={(e) => setAreaCode(e.target.value)}
                placeholder="Contoh: Lt. 3 · Kamar 301–315"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Kategori Pekerjaan <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none font-medium"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Tim Pelaksana, Shift & Prioritas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tim Pelaksana / Vendor <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={teamOrVendor}
                onChange={(e) => setTeamOrVendor(e.target.value)}
                placeholder="Contoh: Tim Room Attendant Shift Pagi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Shift Kerja</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none font-medium"
              >
                <option value="Shift Pagi">Shift Pagi</option>
                <option value="Shift Siang">Shift Siang</option>
                <option value="Shift Malam">Shift Malam</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tingkat Prioritas</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ProjectPriority)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none font-medium"
              >
                <option value="Tinggi">Tinggi (Prioritas Utama / VIP)</option>
                <option value="Sedang">Sedang (Preventive Rutin)</option>
                <option value="Rendah">Rendah (Back of House)</option>
              </select>
            </div>
          </div>

          {/* Row 4: Start Date & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tanggal Mulai</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Target Selesai <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 focus:ring-2 focus:ring-amber-500 focus:outline-none font-semibold text-slate-900"
              />
            </div>
          </div>

          {/* Row 5: PIC & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Penanggung Jawab (PIC)</label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                placeholder="Contoh: Rina Kusuma (Floor Supervisor)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email PIC (Notifikasi H-14)</label>
              <input
                type="email"
                value={picEmail}
                onChange={(e) => setPicEmail(e.target.value)}
                placeholder="hk.spv@midtownhotel.co.id"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Row 6: Status & Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Status Pengerjaan</label>
              <select
                value={status}
                onChange={(e) => {
                  const next = e.target.value as ProjectStatus;
                  setStatus(next);
                  if (next === 'Selesai') setProgressPercent(100);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none font-medium"
              >
                <option value="Belum Dikerjakan">Belum Dikerjakan</option>
                <option value="Dalam Proses">Dalam Proses</option>
                <option value="Menunggu QC">Menunggu QC (Inspeksi Supervisor)</option>
                <option value="Selesai">Selesai &amp; Lulus QC</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Progress ({progressPercent}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progressPercent}
                disabled={checklist.length > 0}
                onChange={(e) => setProgressPercent(Number(e.target.value))}
                className="w-full accent-teal-700 mt-2 cursor-pointer disabled:opacity-60"
              />
              {checklist.length > 0 && (
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Dihitung otomatis dari checklist SOP di bawah.
                </p>
              )}
            </div>
          </div>

          {/* Interactive SOP Checklist Section */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                <ListChecks className="w-4 h-4 text-teal-700" />
                <span>Checklist Langkah Kerja (SOP)</span>
              </div>
              <span className="text-xs font-mono font-bold text-teal-700 tabular-nums">
                {checklist.filter((c) => c.done).length}/{checklist.length} selesai
              </span>
            </div>

            {checklist.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 p-2 rounded-lg border text-xs ${
                      item.done
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklist(item.id)}
                      className="flex items-center gap-2 text-left flex-1 cursor-pointer"
                    >
                      {item.done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      )}
                      <span className={item.done ? 'line-through text-slate-500' : 'text-slate-800 font-medium'}>
                        {item.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(item.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hapus langkah"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={newChecklistLabel}
                onChange={(e) => setNewChecklistLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
                placeholder="Tambah langkah SOP baru (mis: Descaling kaca shower)..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={handleAddChecklistItem}
                className="px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </div>

          {/* Upload Foto Before/After */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-50/70 via-slate-50 to-emerald-50/40 border border-teal-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-teal-700 text-white rounded-lg shadow-xs">
                  <FolderPlus className="w-4 h-4" />
                </div>
                <div>
                  <label className="font-extrabold text-slate-900 block text-xs">
                    Upload Foto Before/After atau Berita Acara Vendor
                  </label>
                  <p className="text-[10px] text-slate-500">
                    Disimpan ke server HK-PRO (atau Google Drive HK jika tersambung)
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-emerald-800 font-bold flex items-center gap-1">
                <Globe className="w-3 h-3 text-emerald-600" />
                <span>Terisolasi</span>
              </span>
            </div>

            <div className="bg-white/80 p-2.5 rounded-xl border border-teal-200 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <FolderCheck className="w-4 h-4 text-teal-700 flex-shrink-0" />
                <span className="truncate text-slate-600 text-[11px]">
                  Folder Drive HK: <strong>{driveFolderId || 'Server Lokal HK-PRO / Otomatis'}</strong>
                </span>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowFolderSettings(!showFolderSettings)}
                  className="text-teal-800 hover:text-teal-950 font-bold text-[11px] flex items-center gap-1 flex-shrink-0 cursor-pointer"
                >
                  <Settings className="w-3 h-3" />
                  <span>{showFolderSettings ? 'Tutup' : 'Ubah Folder'}</span>
                </button>
              )}
            </div>

            {showFolderSettings && isAdmin && (
              <div className="p-3 bg-white rounded-xl border border-teal-300 space-y-1.5">
                <label className="font-bold text-slate-800 text-[11px] block">
                  ID Folder Google Drive Khusus Housekeeping:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customFolderId}
                    onChange={(e) => setCustomFolderId(e.target.value)}
                    placeholder="Tempel Link Folder Drive HK baru..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = extractDriveFolderId(customFolderId);
                      setCustomFolderId(clean);
                      if (onSaveDriveFolderId) onSaveDriveFolderId(clean);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 text-white font-bold text-xs hover:bg-teal-800 transition cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            )}

            {fileUrl && !selectedFile && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs shadow-xs">
                <div className="flex items-center gap-2 truncate">
                  <ClipboardList className="w-4 h-4 text-teal-700 flex-shrink-0" />
                  <span className="font-bold text-slate-800 truncate">
                    {fileName || 'Dokumentasi_Project_HK'}
                  </span>
                </div>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold rounded-lg flex items-center gap-1.5 flex-shrink-0 border border-teal-200 transition"
                >
                  <span>Buka File</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {imagePreview && (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900/5 max-h-48 flex items-center justify-center p-2">
                <img
                  src={imagePreview}
                  alt="Pratinjau Foto"
                  className="max-h-44 rounded-lg object-contain shadow-xs"
                />
              </div>
            )}

            {selectedFile && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 truncate">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-bold text-emerald-900 truncate">{selectedFile.name}</span>
                  <span className="text-[10px] text-emerald-700 font-mono">
                    ({(selectedFile.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setFileBase64('');
                    setImagePreview(null);
                  }}
                  className="text-rose-600 hover:text-rose-800 text-xs font-bold ml-2 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            )}

            <input
              type="file"
              id="filePicker"
              accept=".pdf,image/*"
              capture="environment"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-700 file:text-white hover:file:bg-teal-800 cursor-pointer shadow-xs"
            />

            <div className="pt-2 border-t border-teal-200/70 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700 text-[11px]">
                  Foto After / Temuan QC (Opsional · Dikirim ke Google Drive):
                </label>
                {afterFileUrl && !afterSelectedFile && (
                  <a
                    href={afterFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-700 hover:underline text-[11px] font-bold flex items-center gap-1"
                  >
                    <span>Lihat Foto Temuan</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <input
                type="file"
                accept="image/*,.pdf"
                capture="environment"
                onChange={handleAfterFileChange}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-700 file:text-white hover:file:bg-slate-800 cursor-pointer"
              />
              {afterSelectedFile && (
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Siap diunggah: {afterSelectedFile.name}
                </p>
              )}
            </div>
          </div>

          {/* Catatan */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Catatan Lapangan / Temuan QC
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Koordinasi dengan Front Office untuk kamar Vacant Dirty, chemical khusus marmer, dll..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white font-bold shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{uploadStatusText || 'Sedang Menyimpan...'}</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{editProject ? 'Simpan Perubahan' : 'Simpan Project HK'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
