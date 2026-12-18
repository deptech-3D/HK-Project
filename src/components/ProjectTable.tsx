import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Plus,
  Download,
  ExternalLink,
  Edit3,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Mail,
  ClipboardList,
  ArrowUpDown,
  FileQuestion,
  RefreshCw,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Minimize2,
  Maximize2,
  Info,
  Upload,
  MapPin,
  Users,
  ListChecks,
  CheckSquare,
  Square
} from 'lucide-react';
import { HousekeepingProject, ProjectCategory, UserAccount } from '../types';
import {
  calculateRemainingDays,
  getProjectDeadlineStatus,
  formatDateIndo,
  exportProjectsToCsv,
  PROJECT_ALERT_DAYS
} from '../utils/projectUtils';
import { CsvImportModal } from './CsvImportModal';
import { useBackOverlay } from '../utils/backNavigation';

interface ProjectTableProps {
  projects: HousekeepingProject[];
  currentUser: UserAccount;
  availableModules?: string[];
  onAddProject: () => void;
  onEditProject: (project: HousekeepingProject) => void;
  onDeleteProject: (project: HousekeepingProject) => void;
  onSendManualReminder: (project: HousekeepingProject) => void;
  onToggleChecklistItem?: (projectId: string, itemId: string) => void;
  onRefreshData?: () => void;
  onImportCsv?: (projects: HousekeepingProject[], mode: 'merge' | 'replace') => void;
  isSyncing?: boolean;
  defaultFilter?: string;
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

export const ProjectTable: React.FC<ProjectTableProps> = ({
  projects,
  currentUser,
  availableModules,
  onAddProject,
  onEditProject,
  onDeleteProject,
  onSendManualReminder,
  onToggleChecklistItem,
  onRefreshData,
  onImportCsv,
  isSyncing = false,
  defaultFilter = 'ALL'
}) => {
  const categories = useMemo(
    () => ['ALL', ...(availableModules && availableModules.length > 0 ? availableModules : DEFAULT_CATEGORIES)],
    [availableModules]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>(defaultFilter);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [sortField, setSortField] = useState<'dueDate' | 'projectName' | 'remainingDays' | 'status'>('remainingDays');
  const [sortAsc, setSortAsc] = useState(true);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  useBackOverlay(isImportModalOpen, () => setIsImportModalOpen(false));
  const [expandedRowIds, setExpandedRowIds] = useState<Set<string>>(new Set());

  const toggleRow = (id: string) => {
    setExpandedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  React.useEffect(() => {
    if (defaultFilter) {
      setSelectedFilter(defaultFilter);
    }
  }, [defaultFilter]);

  const stats = useMemo(() => {
    let warningCount = 0;
    let overdueCount = 0;
    let safeCount = 0;
    let completedCount = 0;

    projects.forEach((item) => {
      if (item.status === 'Selesai') {
        completedCount++;
        return;
      }
      const days = calculateRemainingDays(item.dueDate);
      if (days < 0) {
        overdueCount++;
      } else if (days <= PROJECT_ALERT_DAYS) {
        warningCount++;
      } else {
        safeCount++;
      }
    });

    return {
      total: projects.length,
      warningCount,
      overdueCount,
      safeCount,
      completedCount,
      urgentTotal: warningCount + overdueCount
    };
  }, [projects]);

  const urgentProjects = useMemo(() => {
    return projects
      .filter((item) => {
        if (item.status === 'Selesai') return false;
        const days = calculateRemainingDays(item.dueDate);
        return days <= PROJECT_ALERT_DAYS;
      })
      .sort((a, b) => calculateRemainingDays(a.dueDate) - calculateRemainingDays(b.dueDate));
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects
      .filter((item) => {
        const query = searchQuery.toLowerCase();
        const matchesQuery =
          (item.projectName || '').toLowerCase().includes(query) ||
          (item.areaCode || '').toLowerCase().includes(query) ||
          (item.category || '').toLowerCase().includes(query) ||
          (item.teamOrVendor || '').toLowerCase().includes(query) ||
          (item.picName || '').toLowerCase().includes(query) ||
          (item.picEmail || '').toLowerCase().includes(query);

        if (!matchesQuery) return false;
        if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;

        const days = calculateRemainingDays(item.dueDate);

        if (selectedFilter === 'WARNING') {
          return days >= 0 && days <= PROJECT_ALERT_DAYS && item.status !== 'Selesai';
        }
        if (selectedFilter === 'EXPIRED') {
          return days < 0 && item.status !== 'Selesai';
        }
        if (selectedFilter === 'SAFE') {
          return days > PROJECT_ALERT_DAYS && item.status !== 'Selesai';
        }
        if (selectedFilter === 'COMPLETED') {
          return item.status === 'Selesai';
        }
        if (selectedFilter === 'PROGRESS') {
          return item.status === 'Dalam Proses';
        }
        if (selectedFilter === 'QC') {
          return item.status === 'Menunggu QC';
        }

        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortField === 'remainingDays') {
          diff = calculateRemainingDays(a.dueDate) - calculateRemainingDays(b.dueDate);
        } else if (sortField === 'dueDate') {
          diff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        } else if (sortField === 'status') {
          diff = (a.status || '').localeCompare(b.status || '');
        } else {
          diff = (a.projectName || '').localeCompare(b.projectName || '');
        }
        return sortAsc ? diff : -diff;
      });
  }, [projects, searchQuery, selectedFilter, selectedCategory, sortField, sortAsc]);

  const toggleAllRows = () => {
    if (expandedRowIds.size === filteredProjects.length && filteredProjects.length > 0) {
      setExpandedRowIds(new Set());
    } else {
      setExpandedRowIds(new Set(filteredProjects.map((p) => p.id)));
    }
  };

  const toggleSort = (field: 'dueDate' | 'projectName' | 'remainingDays' | 'status') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Urgent Warning Banner */}
      {stats.urgentTotal > 0 && (
        <div className="bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-amber-500/15 border border-amber-400/50 rounded-2xl p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-md shadow-amber-500/25 flex-shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Perhatian Jadwal: {stats.urgentTotal} Project Housekeeping Perlu Prioritas
                  </h3>
                  <span className="text-xs font-bold text-amber-800">
                    &middot; Pengingat H-{PROJECT_ALERT_DAYS} Aktif
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Terdapat <strong className="text-amber-700 tabular-nums">{stats.warningCount} project</strong> mendekati target (&le; {PROJECT_ALERT_DAYS} hari) dan{' '}
                  <strong className="text-rose-700 tabular-nums">{stats.overdueCount} project</strong> melewati target selesai.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setSelectedFilter('WARNING')}
                className="flex-1 sm:flex-none px-3.5 py-2 text-xs font-bold text-amber-900 bg-amber-200/70 hover:bg-amber-300 rounded-lg transition border border-amber-300 whitespace-nowrap cursor-pointer"
              >
                Tampilkan Target H-14
              </button>
              {stats.overdueCount > 0 && (
                <button
                  onClick={() => setSelectedFilter('EXPIRED')}
                  className="flex-1 sm:flex-none px-3.5 py-2 text-xs font-bold text-rose-900 bg-rose-200/70 hover:bg-rose-300 rounded-lg transition border border-rose-300 whitespace-nowrap cursor-pointer"
                >
                  Lihat Terlambat
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-amber-300/50 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {urgentProjects.slice(0, 3).map((item) => {
              const days = calculateRemainingDays(item.dueDate);
              const isPast = days < 0;
              return (
                <div
                  key={item.id}
                  onClick={() => onEditProject(item)}
                  className="bg-white/90 hover:bg-white p-2.5 rounded-lg border border-amber-300/60 shadow-xs cursor-pointer transition flex items-center justify-between gap-2"
                >
                  <div className="truncate">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.projectName}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.areaCode} &middot; {item.progressPercent}%
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap tabular-nums ${
                      isPast
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {isPast ? `${Math.abs(days)} hr lalu` : `H-${days}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div
          onClick={() => setSelectedFilter('ALL')}
          className={`p-4 rounded-xl border transition cursor-pointer shadow-xs ${
            selectedFilter === 'ALL'
              ? 'bg-teal-50/70 border-teal-500 ring-2 ring-teal-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Project</span>
            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2 tabular-nums">{stats.total}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Semua program kerja HK</p>
        </div>

        <div
          onClick={() => setSelectedFilter('WARNING')}
          className={`p-4 rounded-xl border transition cursor-pointer shadow-xs ${
            selectedFilter === 'WARNING'
              ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-500/20'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Target H-14</span>
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2 tabular-nums">{stats.warningCount}</p>
          <p className="text-[11px] text-amber-700/80 mt-0.5">&le; {PROJECT_ALERT_DAYS} hari menuju target</p>
        </div>

        <div
          onClick={() => setSelectedFilter('EXPIRED')}
          className={`p-4 rounded-xl border transition cursor-pointer shadow-xs ${
            selectedFilter === 'EXPIRED'
              ? 'bg-rose-50/80 border-rose-400 ring-2 ring-rose-500/20'
              : 'bg-white border-slate-200 hover:border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Terlambat</span>
            <div className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 mt-2 tabular-nums">{stats.overdueCount}</p>
          <p className="text-[11px] text-rose-700/80 mt-0.5">Melewati tanggal target</p>
        </div>

        <div
          onClick={() => setSelectedFilter('SAFE')}
          className={`p-4 rounded-xl border transition cursor-pointer shadow-xs ${
            selectedFilter === 'SAFE'
              ? 'bg-teal-50/80 border-teal-400 ring-2 ring-teal-500/20'
              : 'bg-white border-slate-200 hover:border-teal-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Terjadwal Aman</span>
            <div className="p-1.5 rounded-lg bg-teal-100 text-teal-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-teal-700 mt-2 tabular-nums">{stats.safeCount}</p>
          <p className="text-[11px] text-teal-700/80 mt-0.5">Target &gt; {PROJECT_ALERT_DAYS} hari lagi</p>
        </div>

        <div
          onClick={() => setSelectedFilter('COMPLETED')}
          className={`p-4 rounded-xl border transition cursor-pointer shadow-xs col-span-2 lg:col-span-1 ${
            selectedFilter === 'COMPLETED'
              ? 'bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Selesai & QC</span>
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2 tabular-nums">{stats.completedCount}</p>
          <p className="text-[11px] text-emerald-700/80 mt-0.5">Lulus inspeksi Housekeeping</p>
        </div>
      </div>

      {/* Control bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama project, area/kamar, tim/vendor, atau PIC..."
              className="w-full pl-9 pr-4 py-2 text-xs md:text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 bg-slate-50/50"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
            <Filter className="w-4 h-4 text-slate-400 hidden sm:block shrink-0" />
            <select
              value={selectedFilter}
              onChange={(e) => setSelectedFilter(e.target.value)}
              className="px-3 py-2 text-xs md:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-medium text-slate-700"
            >
              <option value="ALL">Semua Jadwal ({stats.total})</option>
              <option value="WARNING">Target H-14 ({stats.warningCount})</option>
              <option value="EXPIRED">Terlambat ({stats.overdueCount})</option>
              <option value="PROGRESS">Dalam Proses</option>
              <option value="QC">Menunggu QC</option>
              <option value="SAFE">Aman &gt; 14 Hari ({stats.safeCount})</option>
              <option value="COMPLETED">Selesai & QC ({stats.completedCount})</option>
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-xs md:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-medium text-slate-700"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'Semua Kategori HK' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end flex-wrap">
          <button
            onClick={toggleAllRows}
            title={expandedRowIds.size === filteredProjects.length ? 'Tutup semua rincian project' : 'Buka semua rincian & checklist SOP'}
            className="px-3 py-2 text-xs font-semibold rounded-lg transition border flex items-center gap-1.5 cursor-pointer bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200 whitespace-nowrap"
          >
            {expandedRowIds.size === filteredProjects.length && filteredProjects.length > 0 ? (
              <Minimize2 className="w-3.5 h-3.5 text-slate-600" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-teal-700" />
            )}
            <span>{expandedRowIds.size === filteredProjects.length && filteredProjects.length > 0 ? 'Tutup Rincian' : 'Buka Semua SOP'}</span>
          </button>

          {onRefreshData && (
            <button
              onClick={onRefreshData}
              disabled={isSyncing}
              title="Perbarui data terbaru dari database"
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Sinkron...' : 'Perbarui'}</span>
            </button>
          )}

          <button
            onClick={() => exportProjectsToCsv(filteredProjects)}
            title="Download Laporan CSV"
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Ekspor CSV</span>
          </button>

          {onImportCsv && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              title="Unggah dan impor file CSV"
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-slate-600" />
              <span>Impor CSV</span>
            </button>
          )}

          <button
            onClick={onAddProject}
            className="px-4 py-2 text-xs font-bold text-white bg-[#0b3b3c] hover:bg-[#0f4c4c] rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Project HK</span>
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-teal-50/80 border border-teal-200 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-teal-950 gap-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-teal-700 flex-shrink-0" />
          <span>
            <strong>Tips Lapangan:</strong> Klik baris project mana saja untuk mencentang <strong>Checklist SOP</strong> secara langsung, melihat PIC, dan membuka foto Before/After di Google Drive.
          </span>
        </div>
        <button
          type="button"
          onClick={toggleAllRows}
          className="text-[11px] text-teal-800 hover:text-teal-950 font-bold underline flex-shrink-0 cursor-pointer whitespace-nowrap"
        >
          {expandedRowIds.size === filteredProjects.length && filteredProjects.length > 0 ? 'Tutup Semua SOP' : 'Buka Semua SOP'}
        </button>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs md:text-sm">
            <thead>
              <tr className="bg-[#0b3b3c] text-white font-semibold text-xs tracking-wider border-b border-teal-900">
                <th className="py-3.5 px-3 w-12 text-center text-teal-200">#</th>
                <th
                  onClick={() => toggleSort('projectName')}
                  className="py-3.5 px-4 cursor-pointer hover:text-amber-300 select-none min-w-[260px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Nama Project, Area &amp; Kategori</span>
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('dueDate')}
                  className="py-3.5 px-4 cursor-pointer hover:text-amber-300 select-none min-w-[150px] whitespace-nowrap"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Jadwal Target</span>
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('remainingDays')}
                  className="py-3.5 px-4 cursor-pointer hover:text-amber-300 select-none min-w-[175px] whitespace-nowrap"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Sisa Waktu &amp; Progress</span>
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('status')}
                  className="py-3.5 px-4 cursor-pointer hover:text-amber-300 select-none min-w-[170px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Status &amp; QC</span>
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                  </div>
                </th>
                <th className="py-3.5 px-4 text-right min-w-[125px] whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileQuestion className="w-10 h-10 text-slate-300" />
                      <p className="font-semibold text-slate-600">Tidak ada project housekeeping ditemukan</p>
                      <p className="text-xs text-slate-400">
                        Sesuaikan kata kunci pencarian atau tambah project baru dari tombol di kanan atas.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProjects.map((item, index) => {
                  const statusInfo = getProjectDeadlineStatus(item);
                  const days = calculateRemainingDays(item.dueDate);
                  const isExpanded = expandedRowIds.has(item.id);
                  const doneTasks = item.checklist ? item.checklist.filter((c) => c.done).length : 0;
                  const totalTasks = item.checklist ? item.checklist.length : 0;

                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        className={`hover:bg-slate-50/80 transition ${
                          days < 0 && item.status !== 'Selesai' ? 'bg-rose-50/30' : ''
                        } ${isExpanded ? 'bg-teal-50/35 ring-1 ring-teal-400/40' : ''}`}
                      >
                        <td className="py-3.5 px-3 text-center text-slate-400 font-mono text-xs align-top">
                          <button
                            type="button"
                            onClick={() => toggleRow(item.id)}
                            className="p-1 rounded hover:bg-slate-200/70 text-slate-500 hover:text-teal-700 transition inline-flex items-center justify-center gap-1 group cursor-pointer"
                            title={isExpanded ? 'Tutup rincian project' : 'Klik untuk checklist SOP & rincian'}
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-teal-700" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700" />
                            )}
                            <span className="font-mono text-xs tabular-nums">{index + 1}</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div
                            onClick={() => toggleRow(item.id)}
                            className="cursor-pointer group select-text"
                            title="Klik untuk membuka Checklist SOP & rincian"
                          >
                            <div className="font-bold text-slate-900 leading-snug group-hover:text-teal-800 transition break-words whitespace-normal text-xs md:text-sm">
                              {item.projectName}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-600">
                              <span className="inline-flex items-center gap-1 font-semibold text-teal-800">
                                <MapPin className="w-3 h-3 text-teal-600" />
                                {item.areaCode}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">&middot;</span>
                              <span>{item.category}</span>
                              <span aria-hidden="true" className="text-slate-300">&middot;</span>
                              <span
                                className={`font-semibold ${
                                  item.priority === 'Tinggi'
                                    ? 'text-rose-600'
                                    : item.priority === 'Sedang'
                                    ? 'text-amber-700'
                                    : 'text-slate-500'
                                }`}
                              >
                                Prioritas {item.priority}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {item.id} &middot; {item.teamOrVendor}
                            </div>
                          </div>
                        </td>

                        <td
                          onClick={() => toggleRow(item.id)}
                          className="py-3.5 px-4 whitespace-nowrap align-top cursor-pointer"
                        >
                          <div className="text-xs">
                            <span className="text-slate-400 text-[11px]">Target:</span>{' '}
                            <strong className="text-slate-900">{formatDateIndo(item.dueDate)}</strong>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Mulai: {formatDateIndo(item.startDate)}
                          </div>
                        </td>

                        <td
                          onClick={() => toggleRow(item.id)}
                          className="py-3.5 px-4 whitespace-nowrap align-top cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${statusInfo.dotColor} flex-shrink-0`} />
                            <span
                              className={`px-2.5 py-0.5 text-xs rounded-full border ${statusInfo.badgeClass}`}
                              title={statusInfo.duration ? statusInfo.duration.fullText : ''}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                          {/* Progress Bar */}
                          <div className="mt-2 w-full max-w-[165px]">
                            <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5 tabular-nums">
                              <span>
                                {totalTasks > 0 ? `SOP ${doneTasks}/${totalTasks}` : 'Progress'}
                              </span>
                              <span className="font-bold text-slate-700">{item.progressPercent}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  item.progressPercent >= 100
                                    ? 'bg-emerald-500'
                                    : item.progressPercent >= 50
                                    ? 'bg-teal-600'
                                    : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(0, item.progressPercent || 0))}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td
                          onClick={() => toggleRow(item.id)}
                          className="py-3.5 px-4 align-top cursor-pointer"
                        >
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-block px-3 py-1 rounded-md text-xs font-bold border transition whitespace-nowrap ${
                                item.status === 'Selesai'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : item.status === 'Menunggu QC'
                                  ? 'bg-teal-50 text-teal-800 border-teal-300'
                                  : item.status === 'Dalam Proses'
                                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {item.status || 'Belum Dikerjakan'}
                            </span>
                            {item.notes && (
                              <p
                                className="text-[11px] text-slate-500 leading-tight mt-0.5 break-words whitespace-normal max-w-[220px] line-clamp-2"
                                title={item.notes}
                              >
                                {item.notes}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                          <div className="flex items-center justify-end gap-1">
                            {item.fileUrl && (
                              <a
                                href={item.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Buka Foto / Berkas Google Drive"
                                className="p-1.5 rounded-lg text-teal-700 hover:bg-teal-50 transition"
                              >
                                <FolderOpen className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              onClick={() => onSendManualReminder(item)}
                              title="Kirim Pengingat Jadwal Manual via Email"
                              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition cursor-pointer"
                            >
                              <Mail className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => onEditProject(item)}
                              title="Edit Project & Checklist SOP"
                              className="p-1.5 rounded-lg text-teal-700 hover:bg-teal-50 hover:text-teal-900 transition cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {currentUser.role === 'Admin' ? (
                              <button
                                onClick={() => onDeleteProject(item)}
                                title="Hapus Project (Khusus Admin)"
                                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <span
                                title="Hanya Admin yang dapat menghapus project"
                                className="p-1.5 text-slate-300 cursor-not-allowed"
                              >
                                <Trash2 className="w-4 h-4" />
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Accordion Drawer */}
                      {isExpanded && (
                        <tr className="bg-teal-50/40 border-b border-teal-200">
                          <td colSpan={6} className="p-3.5 sm:p-5">
                            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-teal-200 shadow-xs space-y-4">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider bg-teal-100/80 px-2.5 py-1 rounded">
                                    Rincian &amp; Checklist SOP
                                  </span>
                                  <span className="text-xs font-mono font-bold text-slate-500">{item.id}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleRow(item.id)}
                                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition"
                                >
                                  <span>Tutup</span>
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                                {/* Interactive Checklist SOP */}
                                <div className="lg:col-span-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                                      <ListChecks className="w-4 h-4 text-teal-700" />
                                      <span>Checklist Langkah Kerja (SOP)</span>
                                    </span>
                                    <span className="font-mono font-bold text-teal-700 tabular-nums">
                                      {item.progressPercent}% Selesai
                                    </span>
                                  </div>

                                  {item.checklist && item.checklist.length > 0 ? (
                                    <div className="space-y-1.5">
                                      {item.checklist.map((chk) => (
                                        <button
                                          key={chk.id}
                                          type="button"
                                          onClick={() => onToggleChecklistItem && onToggleChecklistItem(item.id, chk.id)}
                                          className={`w-full text-left p-2 rounded-lg border flex items-start gap-2 transition cursor-pointer ${
                                            chk.done
                                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                                              : 'bg-white border-slate-200 text-slate-700 hover:border-teal-300'
                                          }`}
                                        >
                                          {chk.done ? (
                                            <CheckSquare className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                          ) : (
                                            <Square className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                                          )}
                                          <span className={chk.done ? 'line-through text-slate-500' : 'font-medium'}>
                                            {chk.label}
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-slate-400 italic">
                                      Belum ada item checklist SOP. Klik "Edit Data" untuk menambahkan langkah SOP.
                                    </p>
                                  )}
                                </div>

                                {/* Metadata Grid */}
                                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div className="bg-teal-50/60 p-3 rounded-xl border border-teal-200">
                                    <span className="text-teal-800 block text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                                      <Users className="w-3.5 h-3.5 text-teal-700" />
                                      <span>Tim Pelaksana / Vendor</span>
                                    </span>
                                    <p className="font-bold text-slate-900 mt-1 text-sm">{item.teamOrVendor || '-'}</p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">Area: {item.areaCode}</p>
                                  </div>

                                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                    <span className="text-slate-500 block text-[11px] font-medium">Penanggung Jawab (PIC):</span>
                                    <p className="font-bold text-slate-900 mt-1 text-sm">{item.picName || '-'}</p>
                                    {item.picEmail && (
                                      <a href={`mailto:${item.picEmail}`} className="text-teal-700 hover:underline text-xs flex items-center gap-1 mt-1">
                                        <Mail className="w-3.5 h-3.5 text-teal-600" />
                                        <span className="truncate">{item.picEmail}</span>
                                      </a>
                                    )}
                                  </div>

                                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                    <span className="text-slate-500 block text-[11px] font-medium">Foto / Dokumen Lapangan:</span>
                                    {item.fileUrl ? (
                                      <div className="mt-1.5">
                                        <a
                                          href={item.fileUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-teal-800 bg-teal-100 hover:bg-teal-200 transition border border-teal-300"
                                        >
                                          <FolderOpen className="w-4 h-4 text-teal-700" />
                                          <span>Buka Dokumentasi</span>
                                          <ExternalLink className="w-3 h-3 text-teal-600" />
                                        </a>
                                      </div>
                                    ) : (
                                      <p className="text-slate-400 italic mt-1 text-xs">Belum ada foto / dokumen diunggah</p>
                                    )}
                                  </div>

                                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                    <span className="text-slate-500 block text-[11px] font-medium">Catatan Lapangan:</span>
                                    <p className="text-slate-700 mt-1 text-xs break-words whitespace-normal">
                                      {item.notes || 'Tidak ada catatan tambahan.'}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => onSendManualReminder(item)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Mail className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Kirim Notifikasi Email</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEditProject(item)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                                  <span>Edit Project &amp; Upload Foto</span>
                                </button>
                                {currentUser.role === 'Admin' && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteProject(item)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Hapus Project</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {onImportCsv && (
        <CsvImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onImport={onImportCsv}
          existingCount={projects.length}
        />
      )}
    </div>
  );
};
