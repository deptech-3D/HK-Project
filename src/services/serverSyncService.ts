import { HousekeepingProject, UserAccount } from '../types';

export async function fetchServerProjects(): Promise<HousekeepingProject[] | null> {
  try {
    const res = await fetch('/api/projects');
    if (!res.ok) return null;
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : null;
  } catch (err) {
    console.warn('Could not fetch server projects:', err);
    return null;
  }
}

export async function saveServerProjects(projects: HousekeepingProject[]): Promise<boolean> {
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projects })
    });
    return res.ok;
  } catch (err) {
    console.warn('Could not save server projects:', err);
    return false;
  }
}

export async function deleteServerProject(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    return res.ok;
  } catch (err) {
    console.warn('Could not delete server project:', err);
    return false;
  }
}

export async function fetchServerUsers(): Promise<UserAccount[] | null> {
  try {
    const res = await fetch('/api/users');
    if (!res.ok) return null;
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : null;
  } catch (err) {
    console.warn('Could not fetch server users:', err);
    return null;
  }
}

export async function saveServerUsers(users: UserAccount[]): Promise<boolean> {
  try {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users })
    });
    return res.ok;
  } catch (err) {
    console.warn('Could not save server users:', err);
    return false;
  }
}

export interface ServerAppConfig {
  webAppUrl: string;
  spreadsheetUrl?: string;
  driveFolderId: string;
  moduleSheetLinks?: Record<string, string>;
  sheetSortOrder?: 'asc' | 'desc';
  customModules?: string[];
  propertyName?: string;
  bannerImageUrl?: string;
}

export async function fetchServerConfig(): Promise<ServerAppConfig | null> {
  try {
    const res = await fetch('/api/config');
    if (!res.ok) return null;
    const json = await res.json();
    return json.success
      ? {
          webAppUrl: json.webAppUrl || '',
          spreadsheetUrl: json.spreadsheetUrl || '',
          driveFolderId: json.driveFolderId || '',
          moduleSheetLinks: json.moduleSheetLinks && typeof json.moduleSheetLinks === 'object' ? json.moduleSheetLinks : {},
          sheetSortOrder: json.sheetSortOrder === 'desc' ? 'desc' : 'asc',
          customModules: Array.isArray(json.customModules) ? json.customModules : [],
          propertyName: json.propertyName || 'Midtown Hotel Samarinda',
          bannerImageUrl: json.bannerImageUrl || ''
        }
      : null;
  } catch {
    return null;
  }
}

export async function saveServerConfig(
  webAppUrl?: string,
  driveFolderId?: string,
  spreadsheetUrl?: string,
  propertyName?: string,
  bannerImageUrl?: string,
  extra?: {
    moduleSheetLinks?: Record<string, string>;
    sheetSortOrder?: 'asc' | 'desc';
    customModules?: string[];
  }
): Promise<boolean> {
  try {
    const payload: any = {};
    if (webAppUrl !== undefined) payload.webAppUrl = webAppUrl;
    if (driveFolderId !== undefined) payload.driveFolderId = driveFolderId;
    if (spreadsheetUrl !== undefined) payload.spreadsheetUrl = spreadsheetUrl;
    if (propertyName !== undefined) payload.propertyName = propertyName;
    if (bannerImageUrl !== undefined) payload.bannerImageUrl = bannerImageUrl;
    if (extra?.moduleSheetLinks !== undefined) payload.moduleSheetLinks = extra.moduleSheetLinks;
    if (extra?.sheetSortOrder !== undefined) payload.sheetSortOrder = extra.sheetSortOrder;
    if (extra?.customModules !== undefined) payload.customModules = extra.customModules;

    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function uploadFileToServer(
  fileName: string,
  base64Data: string
): Promise<{ success: boolean; fileUrl: string; fileName: string } | null> {
  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, base64Data })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data : null;
  } catch {
    return null;
  }
}
