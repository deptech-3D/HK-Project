import { HousekeepingProject, ProjectChecklistItem } from '../types';

const INDO_MONTHS: Record<string, number> = {
  januari: 1, jan: 1, january: 1,
  februari: 2, feb: 2, pebruari: 2, february: 2,
  maret: 3, mar: 3, march: 3,
  april: 4, apr: 4,
  mei: 5, may: 5,
  juni: 6, jun: 6, june: 6,
  juli: 7, jul: 7, july: 7,
  agustus: 8, agu: 8, ags: 8, aug: 8, august: 8,
  september: 9, sep: 9, sept: 9,
  oktober: 10, okt: 10, oct: 10, october: 10,
  november: 11, nov: 11, nopember: 11,
  desember: 12, des: 12, dec: 12, december: 12
};

export function parseFlexibleDate(dateStr: string | undefined | null): Date | null {
  if (!dateStr) return null;
  const raw = String(dateStr).trim();
  if (!raw || raw === '-' || raw.toLowerCase() === 'tidak ada' || raw.toLowerCase() === 'berkelanjutan') {
    return null;
  }

  const gvizMatch = raw.match(/^Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})\)/i);
  if (gvizMatch) {
    const y = parseInt(gvizMatch[1], 10);
    const m = parseInt(gvizMatch[2], 10);
    const d = parseInt(gvizMatch[3], 10);
    const dt = new Date(y, m, d);
    dt.setHours(0, 0, 0, 0);
    return isNaN(dt.getTime()) ? null : dt;
  }

  const isoMatch = raw.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    const dt = new Date(y, m - 1, d);
    dt.setHours(0, 0, 0, 0);
    return isNaN(dt.getTime()) ? null : dt;
  }

  const dmyMatch = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:\s|$)/);
  if (dmyMatch) {
    const p1 = parseInt(dmyMatch[1], 10);
    const p2 = parseInt(dmyMatch[2], 10);
    let y = parseInt(dmyMatch[3], 10);
    if (y < 100) {
      y += y < 70 ? 2000 : 1900;
    }

    let day = p1;
    let month = p2;
    if (p2 > 12 && p1 <= 12) {
      month = p1;
      day = p2;
    }

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const dt = new Date(y, month - 1, day);
      dt.setHours(0, 0, 0, 0);
      return isNaN(dt.getTime()) ? null : dt;
    }
  }

  const textMonthMatch = raw.match(/^(\d{1,2})?\s*([a-zA-Z]+)\s+(\d{2,4})$/);
  if (textMonthMatch) {
    const day = textMonthMatch[1] ? parseInt(textMonthMatch[1], 10) : 1;
    const monthName = textMonthMatch[2].toLowerCase();
    let y = parseInt(textMonthMatch[3], 10);
    if (y < 100) {
      y += y < 70 ? 2000 : 1900;
    }
    const month = INDO_MONTHS[monthName];
    if (month) {
      const dt = new Date(y, month - 1, day);
      dt.setHours(0, 0, 0, 0);
      return isNaN(dt.getTime()) ? null : dt;
    }
  }

  const fallback = new Date(raw);
  if (!isNaN(fallback.getTime())) {
    fallback.setHours(0, 0, 0, 0);
    return fallback;
  }

  return null;
}

export function normalizeDateToISO(dateStr: string | undefined | null): string {
  const dt = parseFlexibleDate(dateStr);
  if (!dt) return dateStr ? String(dateStr).trim() : '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateRemainingDays(dueDateStr: string, baseDate = new Date()): number {
  const due = parseFlexibleDate(dueDateStr);
  if (!due) return 9999;
  const now = new Date(baseDate);
  due.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);

  const diffTime = due.getTime() - now.getTime();
  const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return isNaN(days) ? 0 : days;
}

export interface HumanDuration {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  isPast: boolean;
  isValid: boolean;
  shortText: string;
  fullText: string;
}

export function getHumanDuration(dueDateStr: string, baseDate = new Date()): HumanDuration {
  const due = parseFlexibleDate(dueDateStr);
  if (!due) {
    return {
      years: 0,
      months: 0,
      days: 0,
      totalDays: 9999,
      isPast: false,
      isValid: false,
      shortText: 'Fleksibel',
      fullText: 'Tanpa Tenggat Tetap'
    };
  }

  const now = new Date(baseDate);
  due.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);

  const diffTime = due.getTime() - now.getTime();
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isPast = totalDays < 0;

  const earlier = isPast ? new Date(due) : new Date(now);
  const later = isPast ? new Date(now) : new Date(due);

  let years = later.getFullYear() - earlier.getFullYear();
  let months = later.getMonth() - earlier.getMonth();
  let days = later.getDate() - earlier.getDate();

  if (days < 0) {
    const prevMonthDays = new Date(later.getFullYear(), later.getMonth(), 0).getDate();
    days += prevMonthDays;
    months--;
  }

  if (months < 0) {
    months += 12;
    years--;
  }

  const fullParts: string[] = [];
  const shortParts: string[] = [];

  if (years > 0) {
    fullParts.push(`${years} Tahun`);
    shortParts.push(`${years} Thn`);
  }
  if (months > 0) {
    fullParts.push(`${months} Bulan`);
    shortParts.push(`${months} Bln`);
  }
  if (days > 0 || (years === 0 && months === 0)) {
    fullParts.push(`${days} Hari`);
    shortParts.push(`${days} Hr`);
  }

  return {
    years,
    months,
    days,
    totalDays,
    isPast,
    isValid: true,
    shortText: shortParts.join(' '),
    fullText: fullParts.join(' ')
  };
}

export const PROJECT_ALERT_DAYS = 14;

export type ProjectDeadlineType = 'safe' | 'warning' | 'overdue' | 'completed';

export interface ProjectDeadlineInfo {
  type: ProjectDeadlineType;
  label: string;
  badgeClass: string;
  dotColor: string;
  description: string;
  duration: HumanDuration;
}

export function getProjectDeadlineStatus(project: HousekeepingProject, baseDate = new Date()): ProjectDeadlineInfo {
  const duration = getHumanDuration(project.dueDate, baseDate);
  const absDays = Math.abs(duration.totalDays);

  if (project.status === 'Selesai') {
    return {
      type: 'completed',
      label: 'Selesai & Lulus QC',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/20',
      dotColor: 'bg-emerald-500',
      description: 'Project housekeeping telah selesai dikerjakan dan lulus inspeksi QC.',
      duration
    };
  }

  if (!duration.isValid) {
    return {
      type: 'safe',
      label: 'Terjadwal Rutin',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200 ring-1 ring-teal-500/20',
      dotColor: 'bg-teal-500',
      description: 'Project rutin berjalan berkala.',
      duration
    };
  }

  if (duration.isPast) {
    const timeFormatted = absDays >= 30 ? duration.shortText : `${absDays} Hari`;
    return {
      type: 'overdue',
      label: `Terlambat ${timeFormatted}`,
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-500/20 font-semibold',
      dotColor: 'bg-rose-600',
      description: `Target penyelesaian telah lewat ${duration.fullText}. Perlu tindak lanjut segera!`,
      duration
    };
  }

  if (duration.totalDays <= PROJECT_ALERT_DAYS) {
    return {
      type: 'warning',
      label: duration.totalDays === 0 ? 'Jatuh Tempo Hari Ini' : `H-${duration.totalDays} (${duration.totalDays} Hr Lagi)`,
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 ring-1 ring-amber-500/20 font-semibold',
      dotColor: 'bg-amber-500',
      description: `Mendekati target penyelesaian (≤ ${PROJECT_ALERT_DAYS} hari).`,
      duration
    };
  }

  const safeTimeFormatted = (duration.years > 0 || duration.months > 0)
    ? `${duration.shortText} Lagi`
    : `${duration.totalDays} Hari Lagi`;

  return {
    type: 'safe',
    label: safeTimeFormatted,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200 ring-1 ring-teal-500/20',
    dotColor: 'bg-teal-500',
    description: `Jadwal masih aman (${duration.fullText} menuju target).`,
    duration
  };
}

export function computeChecklistProgress(checklist?: ProjectChecklistItem[], fallback = 0): number {
  if (!checklist || checklist.length === 0) return fallback;
  const doneCount = checklist.filter((c) => c.done).length;
  return Math.round((doneCount / checklist.length) * 100);
}

export function formatDateIndo(dateStr: string): string {
  if (!dateStr || dateStr.trim() === '-') return '-';
  const d = parseFlexibleDate(dateStr);
  if (!d) return dateStr;
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function generateProjectEmailHtmlTemplate(
  project: HousekeepingProject,
  daysRemaining: number,
  adminEmail: string
): { subject: string; body: string } {
  const isUrgent = daysRemaining <= 3;
  const isOverdue = daysRemaining < 0;

  const statusTitle = isOverdue
    ? 'PERINGATAN PROJECT TERLAMBAT: PERLU TINDAK LANJUT SEGERA'
    : isUrgent
    ? `PRIORITAS MENDESAK H-${daysRemaining}: TARGET HOUSEKEEPING SEGERA TIBA`
    : `PENGINGAT JADWAL H-${daysRemaining}: PROJECT HOUSEKEEPING MENDEKATI TARGET`;

  const bannerColor = isOverdue ? '#be123c' : isUrgent ? '#d97706' : '#0f766e';

  const subject = `[HK-PRO] Pengingat Project: ${project.projectName} (${project.areaCode}) - ${
    isOverdue ? `Terlambat ${Math.abs(daysRemaining)} Hari` : `Sisa ${daysRemaining} Hari`
  }`;

  const body = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #334155; margin: 0; padding: 20px; background-color: #f8fafc; }
      .container { max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
      .header { background: ${bannerColor}; color: #ffffff; padding: 24px; text-align: center; }
      .header h2 { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: -0.3px; }
      .content { padding: 28px; }
      .alert-box { background: #fffbeb; border: 1px solid #fde68a; padding: 14px 18px; margin-bottom: 24px; border-radius: 8px; font-size: 14px; color: #92400e; }
      .table-info { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
      .table-info td { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
      .table-info td.label { font-weight: 600; color: #64748b; width: 38%; background-color: #f8fafc; }
      .table-info td.val { color: #0f172a; font-weight: 500; }
      .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
      .btn { display: inline-block; background: #0f766e; color: #ffffff !important; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; text-align: center; margin-top: 10px; }
      .footer { background: #f1f5f9; padding: 18px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h2>${statusTitle}</h2>
      </div>
      <div class="content">
        <p>Yth. <strong>${project.picName || 'Supervisor / PIC Housekeeping'}</strong>,</p>
        <p>Sistem Monitoring Project Housekeeping (<strong>HK-PRO</strong>) mengingatkan bahwa jadwal penyelesaian project berikut memerlukan perhatian tim Anda:</p>

        <div class="alert-box">
          <strong>Status Tenggat:</strong> ${
            isOverdue
              ? `Target selesai sudah terlewat <strong>${Math.abs(daysRemaining)} hari</strong> dari tanggal <strong>${formatDateIndo(project.dueDate)}</strong>.`
              : `Sisa waktu pengerjaan <strong>${daysRemaining} hari</strong> menuju target <strong>${formatDateIndo(project.dueDate)}</strong>.`
          } Progress saat ini: <strong>${project.progressPercent}%</strong>.
        </div>

        <table class="table-info">
          <tr>
            <td class="label">Nama Project</td>
            <td class="val"><strong>${project.projectName}</strong></td>
          </tr>
          <tr>
            <td class="label">Area / Lokasi</td>
            <td class="val">${project.areaCode}</td>
          </tr>
          <tr>
            <td class="label">Kategori</td>
            <td class="val">${project.category}</td>
          </tr>
          <tr>
            <td class="label">Tim / Vendor</td>
            <td class="val">${project.teamOrVendor}</td>
          </tr>
          <tr>
            <td class="label">Mulai / Target Selesai</td>
            <td class="val">${formatDateIndo(project.startDate)} s.d. <span class="badge">${formatDateIndo(project.dueDate)}</span></td>
          </tr>
          <tr>
            <td class="label">Status & Progress</td>
            <td class="val"><strong>${project.status} (${project.progressPercent}%)</strong></td>
          </tr>
          <tr>
            <td class="label">Penanggung Jawab</td>
            <td class="val">${project.picName} (${project.picEmail})</td>
          </tr>
          ${project.notes ? `<tr><td class="label">Catatan Lapangan</td><td class="val">${project.notes}</td></tr>` : ''}
        </table>

        ${project.fileUrl ? `
          <div style="text-align: center; margin: 20px 0;">
            <a href="${project.fileUrl}" class="btn" target="_blank">Buka Foto / Dokumentasi di Google Drive</a>
          </div>
        ` : ''}

        <p style="font-size: 13px; color: #475569; margin-top: 20px;">
          Notifikasi otomatis ini dikirim oleh HK-PRO &bull; Tembusan (CC): <code>${adminEmail}</code>.
        </p>
      </div>
      <div class="footer">
        HK-PRO &copy; ${new Date().getFullYear()} &bull; Housekeeping Project & Preventive Maintenance Hub
      </div>
    </div>
  </body>
  </html>
  `;

  return { subject, body };
}

export function exportProjectsToCsv(projects: HousekeepingProject[]): void {
  const headers = [
    'ID_Project',
    'Nama_Project',
    'Area_Lokasi',
    'Kategori',
    'Tim_atau_Vendor',
    'Tanggal_Mulai',
    'Target_Selesai',
    'Sisa_Hari',
    'Prioritas',
    'Progress_Persen',
    'Penanggung_Jawab',
    'Email_PIC',
    'Link_Foto_Drive',
    'Status_Project',
    'Catatan',
    'Terakhir_Notif_Sent'
  ];

  const rows = projects.map((item) => {
    const sisa = calculateRemainingDays(item.dueDate);
    return [
      `"${item.id}"`,
      `"${(item.projectName || '').replace(/"/g, '""')}"`,
      `"${(item.areaCode || '').replace(/"/g, '""')}"`,
      `"${(item.category || '').replace(/"/g, '""')}"`,
      `"${(item.teamOrVendor || '').replace(/"/g, '""')}"`,
      `"${item.startDate || ''}"`,
      `"${item.dueDate || ''}"`,
      sisa,
      `"${item.priority || 'Sedang'}"`,
      item.progressPercent ?? 0,
      `"${(item.picName || '').replace(/"/g, '""')}"`,
      `"${(item.picEmail || '').replace(/"/g, '""')}"`,
      `"${(item.fileUrl || '').replace(/"/g, '""')}"`,
      `"${item.status || ''}"`,
      `"${(item.notes || '').replace(/"/g, '""')}"`,
      `"${item.lastNotifSent || ''}"`
    ].join(',');
  });

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Laporan_Project_Housekeeping_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function parseProjectsFromCsv(csvText: string): HousekeepingProject[] {
  if (!csvText || !csvText.trim()) return [];

  const parseRows = (text: string): string[][] => {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let insideQuote = false;

    const firstLine = text.split('\n')[0] || '';
    const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (insideQuote && nextChar === '"') {
          currentCell += '"';
          i++;
        } else {
          insideQuote = !insideQuote;
        }
      } else if (char === delimiter && !insideQuote) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if ((char === '\r' || char === '\n') && !insideQuote) {
        if (char === '\r' && nextChar === '\n') i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some(c => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some(c => c.length > 0)) {
        rows.push(currentRow);
      }
    }

    return rows;
  };

  const rawRows = parseRows(csvText.replace(/^\uFEFF/, ''));
  if (rawRows.length === 0) return [];

  let startIndex = 0;
  const headerCandidates = ['id', 'nama', 'project', 'area', 'kategori', 'tim', 'tanggal', 'target', 'pic', 'status'];
  const firstRowJoined = rawRows[0].join(' ').toLowerCase();
  if (headerCandidates.some(h => firstRowJoined.includes(h))) {
    startIndex = 1;
  }

  const results: HousekeepingProject[] = [];

  for (let i = startIndex; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (row.length === 0 || row.every(c => !c)) continue;

    const hasPriorityCol = row.length >= 14;
    const progressRaw = hasPriorityCol ? parseInt(row[9] || '0', 10) : 0;

    results.push({
      id: row[0] || `HKP-IMP-${Date.now()}-${i}`,
      projectName: row[1] || `Project Housekeeping ${i}`,
      areaCode: row[2] || 'Area Umum',
      category: (row[3] as any) || 'Deep Cleaning Kamar',
      teamOrVendor: row[4] || 'Tim Housekeeping',
      startDate: normalizeDateToISO(row[5]),
      dueDate: normalizeDateToISO(row[6]),
      priority: hasPriorityCol ? ((row[8] as any) || 'Sedang') : 'Sedang',
      progressPercent: isNaN(progressRaw) ? 0 : Math.min(100, Math.max(0, progressRaw)),
      picName: (hasPriorityCol ? row[10] : row[8]) || 'Supervisor HK',
      picEmail: (hasPriorityCol ? row[11] : row[9]) || 'hk.admin@midtownhotel.co.id',
      fileUrl: (hasPriorityCol ? row[12] : row[10]) || '',
      status: ((hasPriorityCol ? row[13] : row[11]) as any) || 'Belum Dikerjakan',
      notes: (hasPriorityCol ? row[14] : row[12]) || '',
      lastNotifSent: (hasPriorityCol ? row[15] : row[13]) || '-'
    });
  }

  return results;
}

export const DEFAULT_HK_MODULES: string[] = [
  'Deep Cleaning Kamar',
  'Public Area & Marble',
  'Carpet & Upholstery',
  'Linen & Curtain',
  'Pest Control & Sanitasi',
  'Renovasi & FF&E',
  'Lainnya'
];

export function getAllActiveHkModules(
  projects: HousekeepingProject[],
  customModules: string[] = []
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const addUnique = (name?: string) => {
    const clean = (name || '').trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    ordered.push(clean);
  };

  DEFAULT_HK_MODULES.forEach(addUnique);
  customModules.forEach(addUnique);
  projects.forEach((p) => addUnique(p.category));

  return ordered;
}

export interface ModuleSheetSpec {
  moduleName: string;
  isCustom: boolean;
  sheetName: string;
  summaryText: string;
  headers: string[];
  dateColumnIndices: number[];
}

export function getModuleSheetSpec(moduleName: string, isCustom = false): ModuleSheetSpec {
  const cleanTabSlug = moduleName
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 24);
  const sheetName = `HK_${cleanTabSlug || 'Modul'}`;

  const customOrInspection =
    isCustom ||
    !DEFAULT_HK_MODULES.includes(moduleName) ||
    moduleName === 'Renovasi & FF&E' ||
    moduleName === 'Pest Control & Sanitasi';

  if (customOrInspection) {
    const headers = [
      'No',
      'Tanggal Mulai',
      'Target Selesai',
      'Jam (WITA)',
      'Shift',
      'Petugas (PIC)',
      'Nama Project',
      'Area / Kamar / Zona',
      'Tim / Vendor',
      'Prioritas',
      'Progress (%)',
      'Status / Alarm',
      'Checklist SOP',
      'Catatan',
      'Link Foto Dokumentasi (Drive)',
      'Link Foto Temuan / After (Drive)'
    ];
    return {
      moduleName,
      isCustom: true,
      sheetName,
      summaryText: `Tab: ${sheetName} (${headers.length} Kolom + 2 Foto Drive)`,
      headers,
      dateColumnIndices: [1, 2]
    };
  }

  const headers = [
    'No',
    'Tanggal Mulai',
    'Target Selesai',
    'Jam (WITA)',
    'Shift',
    'Petugas (PIC)',
    'Nama Project',
    'Area / Kamar',
    'Status / Alarm',
    'Progress (%)',
    'Checklist SOP',
    'Catatan',
    'Link Foto Project (Drive)'
  ];

  return {
    moduleName,
    isCustom: false,
    sheetName,
    summaryText: `Tab: ${sheetName} (${headers.length} Kolom · Tanggal WITA + Foto Drive)`,
    headers,
    dateColumnIndices: [1, 2]
  };
}

export function formatJamWita(isoOrUpdated?: string): string {
  try {
    const baseDate = isoOrUpdated && !isNaN(Date.parse(isoOrUpdated)) ? new Date(isoOrUpdated) : new Date();
    return (
      new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Makassar',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })
        .format(baseDate)
        .replace('.', ':') + ' WITA'
    );
  } catch {
    return '08:00 WITA';
  }
}

export function buildModuleSyncPayload(
  moduleName: string,
  projects: HousekeepingProject[],
  spreadsheetIdOrUrl: string,
  sortOrder: 'asc' | 'desc' = 'asc',
  driveFolderId = '',
  customModules: string[] = []
) {
  const isCustom = customModules.includes(moduleName) || !DEFAULT_HK_MODULES.includes(moduleName);
  const spec = getModuleSheetSpec(moduleName, isCustom);

  const moduleProjects = projects
    .filter((p) => (p.category || 'Lainnya') === moduleName)
    .slice()
    .sort((a, b) => {
      const aDate = parseFlexibleDate(a.startDate || a.dueDate)?.getTime() ?? 0;
      const bDate = parseFlexibleDate(b.startDate || b.dueDate)?.getTime() ?? 0;
      if (aDate !== bDate) {
        return sortOrder === 'asc' ? aDate - bDate : bDate - aDate;
      }
      const aDue = parseFlexibleDate(a.dueDate)?.getTime() ?? 0;
      const bDue = parseFlexibleDate(b.dueDate)?.getTime() ?? 0;
      return sortOrder === 'asc' ? aDue - bDue : bDue - aDue;
    });

  const rows = moduleProjects.map((item, idx) => {
    const statusInfo = getProjectDeadlineStatus(item);
    const alarmText = `${item.status} · ${statusInfo.label}`;
    const doneTasks = item.checklist ? item.checklist.filter((c) => c.done).length : 0;
    const totalTasks = item.checklist ? item.checklist.length : 0;
    const checklistSummary =
      totalTasks > 0
        ? `${doneTasks}/${totalTasks} selesai: ${item.checklist!.map((c) => `${c.done ? '[v]' : '[ ]'} ${c.label}`).join('; ')}`
        : '-';
    const shiftText = item.shift || (item.teamOrVendor?.toLowerCase().includes('malam') ? 'Shift Malam' : item.teamOrVendor?.toLowerCase().includes('siang') ? 'Shift Siang' : 'Shift Pagi');
    const jamWita = formatJamWita(item.updatedAt || item.createdAt);
    const startIso = normalizeDateToISO(item.startDate) || new Date().toISOString().slice(0, 10);
    const dueIso = normalizeDateToISO(item.dueDate) || startIso;

    if (spec.isCustom) {
      return [
        idx + 1,
        startIso,
        dueIso,
        jamWita,
        shiftText,
        item.picName || '-',
        item.projectName || '-',
        item.areaCode || '-',
        item.teamOrVendor || '-',
        item.priority || 'Sedang',
        `${item.progressPercent ?? 0}%`,
        alarmText,
        checklistSummary,
        item.notes || '-',
        item.fileUrl || '-',
        item.afterFileUrl || '-'
      ];
    }

    return [
      idx + 1,
      startIso,
      dueIso,
      jamWita,
      shiftText,
      item.picName || '-',
      item.projectName || '-',
      item.areaCode || '-',
      alarmText,
      `${item.progressPercent ?? 0}%`,
      checklistSummary,
      item.notes || '-',
      item.fileUrl || '-'
    ];
  });

  return {
    action: 'sync_pm_table',
    spreadsheetId: spreadsheetIdOrUrl.trim(),
    sheetName: spec.sheetName,
    moduleName,
    sortOrder,
    timezone: 'Asia/Makassar',
    driveFolderId: driveFolderId || '',
    headers: spec.headers,
    dateColumnIndices: spec.dateColumnIndices,
    rows,
    projectCount: rows.length
  };
}
