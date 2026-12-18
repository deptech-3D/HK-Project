export type UserRole = 'Admin' | 'Staff';

export type ProjectStatus = 'Belum Dikerjakan' | 'Dalam Proses' | 'Menunggu QC' | 'Selesai';

export type ProjectPriority = 'Tinggi' | 'Sedang' | 'Rendah';

export type DefaultProjectCategory =
  | 'Deep Cleaning Kamar'
  | 'Public Area & Marble'
  | 'Carpet & Upholstery'
  | 'Linen & Curtain'
  | 'Pest Control & Sanitasi'
  | 'Renovasi & FF&E'
  | 'Lainnya';

export type ProjectCategory = DefaultProjectCategory | (string & {});

export type SheetSortOrder = 'asc' | 'desc';

export interface ProjectChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface HousekeepingProject {
  id: string;
  projectName: string;        // Nama Project Housekeeping
  areaCode: string;           // Area / Zona / Nomor Kamar
  category: ProjectCategory;  // Kategori / Modul Pekerjaan Housekeeping
  teamOrVendor: string;       // Tim Pelaksana / Vendor
  shift?: string;             // Shift Pagi / Shift Siang / Shift Malam
  startDate: string;          // Tanggal Mulai (YYYY-MM-DD)
  dueDate: string;            // Target Selesai (YYYY-MM-DD)
  priority: ProjectPriority;  // Tingkat Prioritas
  progressPercent: number;    // Persentase Progress (0 - 100)
  checklist?: ProjectChecklistItem[];
  picName: string;            // Penanggung Jawab (Supervisor / Attendant)
  picEmail: string;           // Email PIC
  fileUrl: string;            // Foto Before / Dokumen Pendukung (URL Google Drive)
  afterFileUrl?: string;      // Foto After / Temuan QC (URL Google Drive)
  fileName?: string;
  fileSize?: string;
  status: ProjectStatus;      // Status Pengerjaan
  notes?: string;
  lastNotifSent?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
  password?: string;
  active: boolean;
  lastLogin?: string;
}

export interface ProjectNotificationLog {
  id: string;
  projectId: string;
  projectName: string;
  areaCode: string;
  picName: string;
  picEmail: string;
  adminEmail: string;
  daysRemaining: number;
  dueDate: string;
  sentAt: string;
  status: 'Terkirim' | 'Gagal';
  htmlSubject: string;
  htmlBody: string;
}

export interface GoogleConnectionConfig {
  spreadsheetId: string;
  driveFolderId: string;
  adminEmail: string;
  webAppUrl: string;
  daysThreshold: number; // default 14 hari untuk project housekeeping
  isConnected: boolean;
}

export interface CodeGsVersionStatus {
  checked: boolean;
  isConnected: boolean;
  isV2: boolean;
  version: string;
  message: string;
  capabilities?: string[];
  checkedAt?: string;
}
