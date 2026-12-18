import { HousekeepingProject, UserAccount } from '../types';
import { normalizeDateToISO, calculateRemainingDays } from '../utils/projectUtils';

function normalizeProjectDates(items: HousekeepingProject[]): HousekeepingProject[] {
  return items.map((item) => {
    const cleanStart = normalizeDateToISO(item.startDate);
    const cleanDue = normalizeDateToISO(item.dueDate);
    return {
      ...item,
      startDate: cleanStart,
      dueDate: cleanDue,
      remainingDays: calculateRemainingDays(cleanDue)
    } as HousekeepingProject & { remainingDays: number };
  });
}

export interface SyncStatus {
  isConnected: boolean;
  webAppUrl: string;
  lastSyncedAt: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  autoSync: boolean;
}

const STORAGE_KEY_WEBAPP_URL = 'hkpro_webapp_url';
const STORAGE_KEY_AUTOSYNC = 'hkpro_autosync';

export const getStoredWebAppUrl = (): string => {
  return localStorage.getItem(STORAGE_KEY_WEBAPP_URL) || '';
};

export const setStoredWebAppUrl = (url: string): void => {
  if (url) {
    localStorage.setItem(STORAGE_KEY_WEBAPP_URL, url.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_WEBAPP_URL);
  }
};

export const getStoredAutoSync = (): boolean => {
  return localStorage.getItem(STORAGE_KEY_AUTOSYNC) === 'true';
};

export const setStoredAutoSync = (enabled: boolean): void => {
  localStorage.setItem(STORAGE_KEY_AUTOSYNC, enabled ? 'true' : 'false');
};

export function extractSpreadsheetId(url: string): string | null {
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

export async function fetchProjectsFromGoogleSheets(
  urlOrWebApp: string
): Promise<{ success: boolean; data?: HousekeepingProject[]; message?: string; errorType?: string }> {
  if (!urlOrWebApp || !urlOrWebApp.startsWith('http')) {
    return { success: false, message: 'URL belum valid atau kosong.' };
  }

  const cleanUrl = urlOrWebApp.trim();

  try {
    const proxyRes = await fetch('/api/sync/fetch-projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: cleanUrl })
    });
    if (proxyRes.ok) {
      const proxyJson = await proxyRes.json();
      if (proxyJson.success && Array.isArray(proxyJson.data)) {
        return { success: true, data: normalizeProjectDates(proxyJson.data) };
      }
      if (proxyJson.errorType || proxyJson.message) {
        return {
          success: false,
          errorType: proxyJson.errorType,
          message: proxyJson.message
        };
      }
    }
  } catch {
    // Fallback to direct fetch
  }

  const sheetId = extractSpreadsheetId(cleanUrl);
  if (sheetId) {
    try {
      const gvizUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&t=${Date.now()}`;
      const response = await fetch(gvizUrl);
      if (!response.ok) {
        throw new Error(`Gagal membuka Spreadsheet (Status ${response.status}).`);
      }
      const text = await response.text();

      if (text.includes('<html') || text.includes('ServiceLogin') || text.includes('accounts.google.com')) {
        return {
          success: false,
          errorType: 'SPREADSHEET_RESTRICTED',
          message: 'Google Spreadsheet Anda masih berstatus "Dibatasi" (Private). Ubah Akses Umum menjadi "Siapa saja yang memiliki link" -> Viewer.'
        };
      }

      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}');
      if (jsonStart === -1 || jsonEnd === -1) {
        throw new Error('Format data Google Sheets tidak dikenali.');
      }
      const parsed = JSON.parse(text.substring(jsonStart, jsonEnd + 1));
      const rows = parsed?.table?.rows;
      if (!Array.isArray(rows) || rows.length === 0) {
        return { success: true, data: [] };
      }

      const items: HousekeepingProject[] = rows
        .map((r: any, idx: number) => {
          const c = r.c || [];
          const getVal = (i: number) => {
            if (!c[i] || c[i].v === null || c[i].v === undefined) return '';
            return String(c[i].f || c[i].v).trim();
          };

          const cleanStart = normalizeDateToISO(getVal(5));
          const cleanDue = normalizeDateToISO(getVal(6));
          const progressNum = parseInt(getVal(9) || '0', 10);

          return {
            id: getVal(0) || `HKP-SHT-${idx + 1}`,
            projectName: getVal(1) || `Project ${idx + 1}`,
            areaCode: getVal(2) || 'Area Umum',
            category: (getVal(3) as any) || 'Deep Cleaning Kamar',
            teamOrVendor: getVal(4) || 'Tim Housekeeping',
            startDate: cleanStart,
            dueDate: cleanDue,
            priority: (getVal(8) as any) || 'Sedang',
            progressPercent: isNaN(progressNum) ? 0 : Math.min(100, Math.max(0, progressNum)),
            picName: getVal(10) || 'Supervisor HK',
            picEmail: getVal(11) || 'hk.admin@midtownhotel.co.id',
            fileUrl: getVal(12) || '',
            status: (getVal(13) as any) || 'Belum Dikerjakan',
            notes: getVal(14) || '',
            lastNotifSent: getVal(15) || '-'
          };
        })
        .filter((item) => item.projectName && !item.projectName.toLowerCase().includes('nama_project'));

      return { success: true, data: normalizeProjectDates(items) };
    } catch (err: any) {
      return {
        success: false,
        message: `Gagal membaca Google Spreadsheet: ${err.message}`
      };
    }
  }

  try {
    const separator = cleanUrl.includes('?') ? '&' : '?';
    const targetUrl = `${cleanUrl}${separator}action=getProjects&t=${Date.now()}`;

    const response = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow'
    });

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
    }

    const text = await response.text();

    if (text.includes('GANTI_DENGAN_SPREADSHEET_ID') || text.includes('Illegal spreadsheet id')) {
      return {
        success: false,
        errorType: 'APPS_SCRIPT_TEMPLATE_ID',
        message: 'Google Apps Script masih berisi template SPREADSHEET_ID. Salin kode dari tab Kode & Panduan lalu Deploy Versi Baru.'
      };
    }

    const json = JSON.parse(text);

    if (json && json.success && Array.isArray(json.data)) {
      return { success: true, data: normalizeProjectDates(json.data) };
    } else if (Array.isArray(json)) {
      return { success: true, data: normalizeProjectDates(json) };
    } else {
      return { success: false, message: json.message || 'Format data dari Google Apps Script tidak dikenali.' };
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal menghubungkan ke Google Apps Script: ${err.message || err}. Pastikan Web App di-deploy dengan akses 'Anyone'.`
    };
  }
}

export async function saveProjectToGoogleSheets(
  webAppUrl: string,
  project: Partial<HousekeepingProject>
): Promise<{ success: boolean; id?: string; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL Web App belum dikonfigurasi.' };
  }

  try {
    const separator = webAppUrl.includes('?') ? '&' : '?';
    const payload = JSON.stringify({
      action: 'saveProjectData',
      projectData: project
    });

    const response = await fetch(`${webAppUrl}${separator}action=saveProjectData`, {
      method: 'POST',
      body: payload,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      redirect: 'follow'
    });

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }

    return await response.json();
  } catch (err: any) {
    return {
      success: false,
      message: `Error koneksi ke Google Sheets: ${err.message || err}`
    };
  }
}

export async function deleteProjectFromGoogleSheets(
  webAppUrl: string,
  projectId: string
): Promise<{ success: boolean; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL Web App belum dikonfigurasi.' };
  }

  try {
    const separator = webAppUrl.includes('?') ? '&' : '?';
    const response = await fetch(`${webAppUrl}${separator}action=deleteProject&id=${encodeURIComponent(projectId)}`, {
      method: 'GET',
      redirect: 'follow'
    });

    return await response.json();
  } catch (err: any) {
    return { success: false, message: err.message || 'Gagal menghapus data di Google Sheets.' };
  }
}

export async function testGoogleAppsScriptConnection(
  webAppUrl: string
): Promise<{ success: boolean; message: string; rowCount?: number; errorType?: string }> {
  if (!webAppUrl || !webAppUrl.trim()) {
    return { success: false, message: 'Masukkan URL Web App atau Spreadsheet terlebih dahulu.' };
  }

  const cleanUrl = webAppUrl.trim();
  if (!cleanUrl.includes('script.google.com') && !cleanUrl.includes('spreadsheets') && !cleanUrl.startsWith('http')) {
    return { success: false, message: 'Format URL harus URL Google Apps Script (/exec) atau Link Google Spreadsheet.' };
  }

  try {
    const res = await fetchProjectsFromGoogleSheets(cleanUrl);
    if (res.success && res.data) {
      return {
        success: true,
        message: `Koneksi berhasil! Terhubung ke Google Sheets dan menemukan ${res.data.length} baris project housekeeping.`,
        rowCount: res.data.length
      };
    } else {
      return {
        success: false,
        errorType: res.errorType,
        message: res.message || 'Gagal menerima respon valid dari Google Sheets / Apps Script.'
      };
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Koneksi gagal: ${err.message || 'Tidak dapat menghubungi server Apps Script'}`
    };
  }
}

export async function batchSaveProjectsToGoogleSheets(
  webAppUrl: string,
  projects: HousekeepingProject[]
): Promise<{ success: boolean; count?: number; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL Web App belum dikonfigurasi.' };
  }

  try {
    const separator = webAppUrl.includes('?') ? '&' : '?';
    const payload = JSON.stringify({
      action: 'batchSaveProjects',
      projects
    });

    const response = await fetch(`${webAppUrl}${separator}action=batchSaveProjects`, {
      method: 'POST',
      body: payload,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      redirect: 'follow'
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch (err: any) {
    let successCount = 0;
    try {
      for (const item of projects) {
        await saveProjectToGoogleSheets(webAppUrl, item);
        successCount++;
      }
      return {
        success: true,
        count: successCount,
        message: `Tersimpan ${successCount} project ke Google Sheets.`
      };
    } catch (fallbackErr: any) {
      return {
        success: false,
        message: `Error koneksi: ${err.message || fallbackErr.message}`
      };
    }
  }
}

export function extractDriveFolderId(urlOrId: string): string {
  if (!urlOrId) return '';
  const trimmed = urlOrId.trim();
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9-_]+)/);
  if (folderMatch) return folderMatch[1];
  const idMatch = trimmed.match(/id=([a-zA-Z0-9-_]+)/);
  if (idMatch) return idMatch[1];
  return trimmed;
}

export async function uploadFileToGoogleDrive(
  webAppUrl: string,
  base64Data: string,
  fileName: string,
  mimeType: string,
  folderId?: string
): Promise<{ success: boolean; fileUrl?: string; fileId?: string; fileName?: string; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL Web App belum dikonfigurasi.' };
  }

  const cleanFolderId = folderId ? extractDriveFolderId(folderId) : undefined;

  // Gunakan server proxy (/api/gdrive/upload-photo) terlebih dahulu agar bebas CORS
  try {
    const proxyRes = await fetch('/api/gdrive/upload-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        webAppUrl: webAppUrl.trim(),
        base64Data,
        fileName,
        mimeType: mimeType || 'image/jpeg',
        folderId: cleanFolderId
      })
    });
    if (proxyRes.ok) {
      const json = await proxyRes.json();
      if (json && json.success) return json;
    }
  } catch {
    // Fallback to direct request
  }

  try {
    const separator = webAppUrl.includes('?') ? '&' : '?';

    const payload = JSON.stringify({
      action: 'uploadFileToDrive',
      base64Data,
      fileName,
      mimeType: mimeType || 'image/jpeg',
      folderId: cleanFolderId
    });

    const response = await fetch(`${webAppUrl}${separator}action=uploadFileToDrive`, {
      method: 'POST',
      body: payload,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      redirect: 'follow'
    });

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }

    return await response.json();
  } catch (err: any) {
    return {
      success: false,
      message: `Error upload ke Google Drive: ${err.message || err}`
    };
  }
}

export async function checkCodeGsVersionViaProxy(webAppUrl: string): Promise<{
  success: boolean;
  isConnected: boolean;
  isV2: boolean;
  version: string;
  message: string;
  capabilities?: string[];
}> {
  if (!webAppUrl || !webAppUrl.trim()) {
    return {
      success: false,
      isConnected: false,
      isV2: false,
      version: '-',
      message: 'URL Web App Apps Script (/exec) belum dimasukkan.'
    };
  }

  try {
    const res = await fetch('/api/gdrive/check-version', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ webAppUrl: webAppUrl.trim() })
    });
    const json = await res.json();
    return {
      success: Boolean(json.success),
      isConnected: Boolean(json.isConnected),
      isV2: Boolean(json.isV2),
      version: String(json.version || '-'),
      capabilities: Array.isArray(json.capabilities) ? json.capabilities : [],
      message: String(json.message || 'Status versi diterima.')
    };
  } catch (err: any) {
    return {
      success: false,
      isConnected: false,
      isV2: false,
      version: '-',
      message: `Gagal memeriksa versi Code.gs: ${err.message}`
    };
  }
}

export async function syncModuleSheetViaProxy(
  webAppUrl: string,
  payload: {
    action: string;
    spreadsheetId: string;
    sheetName: string;
    moduleName: string;
    sortOrder: 'asc' | 'desc';
    timezone: string;
    driveFolderId: string;
    headers: string[];
    dateColumnIndices: number[];
    rows: any[][];
  }
): Promise<{
  success: boolean;
  version?: string;
  rowsWritten?: number;
  sheetName?: string;
  updatedAtWita?: string;
  message?: string;
}> {
  if (!webAppUrl || !webAppUrl.trim()) {
    return { success: false, message: 'URL Web App Apps Script (/exec) belum diisi di Pengaturan.' };
  }
  const sheetId = extractSpreadsheetId(payload.spreadsheetId) || payload.spreadsheetId.trim();
  if (!sheetId || sheetId.length < 10) {
    return { success: false, message: `Link / ID Google Spreadsheet untuk modul "${payload.moduleName}" belum diisi.` };
  }

  try {
    const res = await fetch('/api/gdrive/sync-sheet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        spreadsheetId: sheetId,
        webAppUrl: webAppUrl.trim()
      })
    });
    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal mengirim data ke Google Sheets via proxy: ${err.message}`
    };
  }
}

export async function checkLoginWithGoogleSheets(
  webAppUrl: string,
  username: string,
  pass: string
): Promise<{ success: boolean; user?: UserAccount; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL Google Apps Script belum tersambung.' };
  }

  const cleanUrl = webAppUrl.trim();
  const separator = cleanUrl.includes('?') ? '&' : '?';

  try {
    const payload = JSON.stringify({
      action: 'checkLogin',
      username: username.trim(),
      password: pass.trim()
    });

    const res = await fetch(`${cleanUrl}${separator}action=checkLogin`, {
      method: 'POST',
      body: payload,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      redirect: 'follow'
    });

    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.user) {
        return {
          success: true,
          user: {
            id: String(data.user.id || `usr-${Date.now()}`),
            username: String(data.user.username),
            fullName: String(data.user.fullName || data.user.username),
            email: String(data.user.email || ''),
            role: data.user.role === 'Admin' ? 'Admin' : 'Staff',
            password: pass.trim(),
            active: true
          }
        };
      }
      if (data && !data.success) {
        return { success: false, message: data.message };
      }
    }
  } catch (postErr) {
    console.warn('POST checkLogin failed, trying GET fallback:', postErr);
  }

  try {
    const getUrl = `${cleanUrl}${separator}action=checkLogin&username=${encodeURIComponent(username.trim())}&password=${encodeURIComponent(pass.trim())}`;
    const resGet = await fetch(getUrl);
    if (resGet.ok) {
      const data = await resGet.json();
      if (data && data.success && data.user) {
        return {
          success: true,
          user: {
            id: String(data.user.id || `usr-${Date.now()}`),
            username: String(data.user.username),
            fullName: String(data.user.fullName || data.user.username),
            email: String(data.user.email || ''),
            role: data.user.role === 'Admin' ? 'Admin' : 'Staff',
            password: pass.trim(),
            active: true
          }
        };
      }
      return { success: false, message: data.message || 'Login gagal.' };
    }
  } catch (err: any) {
    return { success: false, message: err.message };
  }

  return { success: false, message: 'Tidak dapat memvalidasi ke Google Sheets.' };
}

export async function fetchUsersFromGoogleSheets(
  webAppUrl: string
): Promise<{ success: boolean; data?: UserAccount[]; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL belum dikonfigurasi.' };
  }

  const cleanUrl = webAppUrl.trim();
  const separator = cleanUrl.includes('?') ? '&' : '?';

  try {
    const res = await fetch(`${cleanUrl}${separator}action=getUsers`, {
      method: 'GET',
      redirect: 'follow'
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return { success: true, data: json.data };
    }
    return { success: false, message: json.message || 'Gagal mengambil user.' };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function saveUserToGoogleSheets(
  webAppUrl: string,
  user: UserAccount
): Promise<{ success: boolean; message?: string }> {
  if (!webAppUrl || !webAppUrl.startsWith('http')) {
    return { success: false, message: 'URL belum dikonfigurasi.' };
  }

  const cleanUrl = webAppUrl.trim();
  const separator = cleanUrl.includes('?') ? '&' : '?';

  try {
    const payload = JSON.stringify({
      action: 'saveUser',
      userData: user
    });

    const res = await fetch(`${cleanUrl}${separator}action=saveUser`, {
      method: 'POST',
      body: payload,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow'
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}
