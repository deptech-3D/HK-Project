export type UserRole = 'Admin' | 'Staff';

export type ProjectStatus = 'Belum Dikerjakan' | 'Dalam Proses' | 'Menunggu QC' | 'Selesai';

export type ProjectPriority = 'Tinggi' | 'Sedang' | 'Rendah';

export type ProjectCategory =
  | 'Deep Cleaning Kamar'
  | 'Carpet & Upholstery'
  | 'Linen & Curtain'
  | 'Public Area & Marble'
  | 'Pest Control & Sanitasi'
  | 'Renovasi & FF&E'
  | 'Lainnya';

export interface ProjectChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface HousekeepingProject {
  id: string;
  projectName: string;        // Nama Project Housekeeping
  areaCode: string;           // Area / Zona / Nomor Kamar
  category: ProjectCategory;  // Kategori Pekerjaan Housekeeping
  teamOrVendor: string;       // Tim Pelaksana / Vendor
  startDate: string;          // Tanggal Mulai (YYYY-MM-DD)
  dueDate: string;            // Target Selesai (YYYY-MM-DD)
  priority: ProjectPriority;  // Tingkat Prioritas
  progressPercent: number;    // Persentase Progress (0 - 100)
  checklist?: ProjectChecklistItem[];
  picName: string;            // Penanggung Jawab (Supervisor / Attendant)
  picEmail: string;           // Email PIC
  fileUrl: string;            // Foto Before / Dokumen Pendukung
  afterFileUrl?: string;      // Foto After / Hasil QC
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
