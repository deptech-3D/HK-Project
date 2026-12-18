import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { ProjectTable } from './components/ProjectTable';
import { ProjectModal } from './components/ProjectModal';
import { EmailSimulatorView } from './components/EmailSimulatorView';
import { UserManagementView } from './components/UserManagementView';
import { CodeExportView } from './components/CodeExportView';
import { LoginView } from './components/LoginView';
import { GoogleSyncBar } from './components/GoogleSyncBar';
import { GoogleSyncModal } from './components/GoogleSyncModal';
import { HomeDashboardView } from './components/HomeDashboardView';
import { BottomNav } from './components/BottomNav';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import { HousekeepingProject, SheetSortOrder, UserAccount } from './types';
import {
  INITIAL_PROJECTS,
  INITIAL_USERS,
  HousekeepingTemplate
} from './data/initialData';
import {
  calculateRemainingDays,
  normalizeDateToISO,
  computeChecklistProgress,
  PROJECT_ALERT_DAYS,
  getAllActiveHkModules,
  buildModuleSyncPayload
} from './utils/projectUtils';
import {
  getStoredWebAppUrl,
  setStoredWebAppUrl,
  getStoredAutoSync,
  setStoredAutoSync,
  fetchProjectsFromGoogleSheets,
  saveProjectToGoogleSheets,
  deleteProjectFromGoogleSheets,
  batchSaveProjectsToGoogleSheets,
  extractDriveFolderId,
  fetchUsersFromGoogleSheets,
  saveUserToGoogleSheets,
  syncModuleSheetViaProxy,
  SyncStatus
} from './services/googleSyncService';
import {
  fetchServerProjects,
  saveServerProjects,
  deleteServerProject,
  fetchServerUsers,
  saveServerUsers,
  fetchServerConfig,
  saveServerConfig
} from './services/serverSyncService';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  RotateCcw,
  Mail,
  Send
} from 'lucide-react';
import {
  useBackOverlay,
  getBackOverlayCount,
  dismissTopBackOverlay,
  subscribeBackOverlays
} from './utils/backNavigation';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem('hkpro_user');
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  const [projects, setProjects] = useState<HousekeepingProject[]>(() => {
    const saved = localStorage.getItem('hkpro_projects');
    if (!saved) return INITIAL_PROJECTS;
    try {
      const parsed: HousekeepingProject[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return INITIAL_PROJECTS;
      }
      return parsed.map((item) => ({
        ...item,
        startDate: normalizeDateToISO(item.startDate),
        dueDate: normalizeDateToISO(item.dueDate)
      }));
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  const [users, setUsers] = useState<UserAccount[]>(() => {
    const saved = localStorage.getItem('hkpro_users');
    if (saved) {
      try {
        const parsed: UserAccount[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_USERS;
  });

  // Completely isolated Google Sheets/Drive state (empty by default, zero Perizinan URLs)
  const [webAppUrl, setWebAppUrl] = useState<string>(() => getStoredWebAppUrl() || '');
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(() => {
    return localStorage.getItem('hkpro_spreadsheet_url') || '';
  });
  const [autoSync, setAutoSync] = useState<boolean>(() => getStoredAutoSync());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [driveFolderId, setDriveFolderId] = useState<string>(() => localStorage.getItem('hkpro_drive_folder') || '');
  const [moduleSheetLinks, setModuleSheetLinks] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('hkpro_module_sheet_links');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [sheetSortOrder, setSheetSortOrder] = useState<SheetSortOrder>(() => {
    return localStorage.getItem('hkpro_sheet_sort_order') === 'desc' ? 'desc' : 'asc';
  });
  const [customModules, setCustomModules] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('hkpro_custom_modules');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [propertyName, setPropertyName] = useState<string>(() => localStorage.getItem('hkpro_property_name') || 'Midtown Hotel Samarinda');
  const [bannerImageUrl, setBannerImageUrl] = useState<string>(() => localStorage.getItem('hkpro_banner_url') || '');

  const activeModules = React.useMemo(
    () => getAllActiveHkModules(projects, customModules),
    [projects, customModules]
  );

  const [activeTab, setActiveTab] = useState<string>('home');
  const [tabStack, setTabStack] = useState<string[]>(['home']);
  const [overlayCount, setOverlayCount] = useState<number>(() => getBackOverlayCount());
  const [tableFilter, setTableFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<HousekeepingProject | null>(null);
  const [templatePrefill, setTemplatePrefill] = useState<HousekeepingTemplate | null>(null);

  const [manualEmailItem, setManualEmailItem] = useState<HousekeepingProject | null>(null);
  const [deletingProject, setDeletingProject] = useState<HousekeepingProject | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((
    message: string,
    type: 'success' | 'error' | 'info' = 'success',
    duration = 4500
  ) => {
    setToast({ message, type });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, duration);
  }, []);

  useBackOverlay(isModalOpen, () => setIsModalOpen(false));
  useBackOverlay(!!deletingProject, () => {
    if (!isDeleting) setDeletingProject(null);
  });
  useBackOverlay(isSyncModalOpen, () => setIsSyncModalOpen(false));
  useBackOverlay(!!manualEmailItem, () => setManualEmailItem(null));

  const tabStackRef = useRef<string[]>(tabStack);
  tabStackRef.current = tabStack;
  const currentUserRef = useRef<UserAccount | null>(currentUser);
  currentUserRef.current = currentUser;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const historyDepthRef = useRef<number>(-1);
  const ignorePopCountRef = useRef<number>(0);
  const exitWindowActiveRef = useRef<boolean>(false);
  const exitTimerRef = useRef<number | null>(null);

  const cancelExitWindow = useCallback(() => {
    if (exitTimerRef.current) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (exitWindowActiveRef.current) {
      exitWindowActiveRef.current = false;
      setToast(null);
    }
  }, []);

  const handleNavigateTab = useCallback((tab: string, filter?: string) => {
    cancelExitWindow();
    if (filter) {
      setTableFilter(filter);
    }
    setActiveTab(tab);
    setTabStack((prev) => {
      if (tab === 'home') {
        const next = ['home'];
        tabStackRef.current = next;
        return next;
      }
      if (prev[prev.length - 1] === tab) {
        return prev;
      }
      const next = [...prev, tab];
      tabStackRef.current = next;
      return next;
    });
  }, [cancelExitWindow]);

  useEffect(() => {
    return subscribeBackOverlays(() => {
      setOverlayCount(getBackOverlayCount());
    });
  }, []);

  useEffect(() => {
    const existingDepth =
      typeof window.history.state?.hkproDepth === 'number'
        ? window.history.state.hkproDepth
        : -1;

    if (existingDepth <= -1) {
      window.history.replaceState({ hkproDepth: -1, hkproRoot: true }, '');
      historyDepthRef.current = -1;
    } else {
      historyDepthRef.current = existingDepth;
    }

    const armHomeGuardOnGesture = () => {
      if (exitWindowActiveRef.current) return;
      if (historyDepthRef.current < 0) {
        window.history.pushState({ hkproDepth: 0, hkproHome: true }, '');
        historyDepthRef.current = 0;
      }
    };

    const handlePopState = (event: PopStateEvent) => {
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        return;
      }

      const stateDepth =
        typeof event.state?.hkproDepth === 'number'
          ? event.state.hkproDepth
          : -1;
      historyDepthRef.current = stateDepth;

      if (getBackOverlayCount() > 0) {
        dismissTopBackOverlay();
        return;
      }

      if (currentUserRef.current && tabStackRef.current.length > 1) {
        const nextStack = tabStackRef.current.slice(0, -1);
        const prevTab = nextStack[nextStack.length - 1] || 'home';
        tabStackRef.current = nextStack;
        setTabStack(nextStack);
        setActiveTab(prevTab);
        return;
      }

      if (!exitWindowActiveRef.current) {
        exitWindowActiveRef.current = true;
        showToastRef.current('Tekan tombol Kembali sekali lagi untuk keluar aplikasi', 'info', 2200);
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = window.setTimeout(() => {
          exitWindowActiveRef.current = false;
          exitTimerRef.current = null;
          if (historyDepthRef.current < 0) {
            window.history.pushState({ hkproDepth: 0, hkproHome: true }, '');
            historyDepthRef.current = 0;
          }
        }, 2200);
        return;
      }

      exitWindowActiveRef.current = false;
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      setToast(null);
    };

    window.addEventListener('pointerup', armHomeGuardOnGesture, { capture: true, passive: true });
    window.addEventListener('touchend', armHomeGuardOnGesture, { capture: true, passive: true });
    window.addEventListener('click', armHomeGuardOnGesture, { capture: true, passive: true });
    window.addEventListener('keydown', armHomeGuardOnGesture, { capture: true, passive: true });
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('pointerup', armHomeGuardOnGesture, { capture: true });
      window.removeEventListener('touchend', armHomeGuardOnGesture, { capture: true });
      window.removeEventListener('click', armHomeGuardOnGesture, { capture: true });
      window.removeEventListener('keydown', armHomeGuardOnGesture, { capture: true });
      window.removeEventListener('popstate', handlePopState);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const liveOverlayCount = getBackOverlayCount();
    const tabDepth = currentUser ? Math.max(0, tabStack.length - 1) : 0;
    const targetDepth = tabDepth + liveOverlayCount;

    if (targetDepth === 0 && historyDepthRef.current < 0) return;
    if (targetDepth > 0 && exitWindowActiveRef.current) cancelExitWindow();

    if (historyDepthRef.current < targetDepth) {
      while (historyDepthRef.current < targetDepth) {
        const nextDepth = historyDepthRef.current + 1;
        window.history.pushState(
          nextDepth === 0
            ? { hkproDepth: 0, hkproHome: true }
            : { hkproDepth: nextDepth, hkproStep: true },
          ''
        );
        historyDepthRef.current = nextDepth;
      }
    } else if (historyDepthRef.current > targetDepth) {
      const delta = historyDepthRef.current - targetDepth;
      historyDepthRef.current = targetDepth;
      ignorePopCountRef.current += 1;
      window.history.go(-delta);
    }
  }, [tabStack, overlayCount, currentUser, cancelExitWindow]);

  useEffect(() => {
    localStorage.setItem('hkpro_projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'hkpro_projects' && e.newValue) {
        try {
          setProjects(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('hkpro_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('hkpro_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('hkpro_user');
    }
  }, [currentUser]);

  const performSync = useCallback(async (silent = false) => {
    const targetUrl = (spreadsheetUrl && spreadsheetUrl.trim()) || (webAppUrl && webAppUrl.trim());

    if (!targetUrl) {
      if (!silent) {
        setIsSyncModalOpen(true);
        showToast('Mode lokal terisolasi aktif. Hubungkan Spreadsheet HK baru jika ingin sinkronisasi cloud.', 'info');
      }
      return;
    }

    setIsSyncing(true);
    setSyncError(null);

    try {
      let res = await fetchProjectsFromGoogleSheets(targetUrl);
      if (!res.success && spreadsheetUrl && webAppUrl) {
        const altUrl = targetUrl === spreadsheetUrl ? webAppUrl : spreadsheetUrl;
        if (altUrl && altUrl !== targetUrl) {
          const altRes = await fetchProjectsFromGoogleSheets(altUrl);
          if (altRes.success) res = altRes;
        }
      }

      if (res.success && res.data) {
        setProjects(res.data);
        saveServerProjects(res.data);
        setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
        if (!silent) {
          showToast(`Berhasil menyinkronkan ${res.data.length} project housekeeping dari Google Sheets HK!`, 'success');
        }
      } else {
        setSyncError(res.message || 'Gagal mengambil data dari Google Sheets HK.');
        if (!silent) {
          showToast(res.message || 'Gagal menyinkronkan data dari Google Sheets HK.', 'error');
        }
      }
    } catch (err: any) {
      setSyncError(err.message || 'Gagal terhubung');
      if (!silent) showToast(`Gagal sync: ${err.message}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [webAppUrl, spreadsheetUrl, showToast]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const srvCfg = await fetchServerConfig();
      if (mounted && srvCfg) {
        if (srvCfg.webAppUrl) {
          setWebAppUrl(srvCfg.webAppUrl);
          setStoredWebAppUrl(srvCfg.webAppUrl);
        }
        if (srvCfg.spreadsheetUrl) {
          setSpreadsheetUrl(srvCfg.spreadsheetUrl);
          localStorage.setItem('hkpro_spreadsheet_url', srvCfg.spreadsheetUrl);
        }
        if (srvCfg.driveFolderId) {
          setDriveFolderId(srvCfg.driveFolderId);
          localStorage.setItem('hkpro_drive_folder', srvCfg.driveFolderId);
        }
        if (srvCfg.moduleSheetLinks && typeof srvCfg.moduleSheetLinks === 'object') {
          setModuleSheetLinks(srvCfg.moduleSheetLinks);
          localStorage.setItem('hkpro_module_sheet_links', JSON.stringify(srvCfg.moduleSheetLinks));
        }
        if (srvCfg.sheetSortOrder === 'asc' || srvCfg.sheetSortOrder === 'desc') {
          setSheetSortOrder(srvCfg.sheetSortOrder);
          localStorage.setItem('hkpro_sheet_sort_order', srvCfg.sheetSortOrder);
        }
        if (Array.isArray(srvCfg.customModules)) {
          setCustomModules(srvCfg.customModules);
          localStorage.setItem('hkpro_custom_modules', JSON.stringify(srvCfg.customModules));
        }
        if (srvCfg.propertyName) {
          setPropertyName(srvCfg.propertyName);
          localStorage.setItem('hkpro_property_name', srvCfg.propertyName);
        }
        if (srvCfg.bannerImageUrl) {
          setBannerImageUrl(srvCfg.bannerImageUrl);
          localStorage.setItem('hkpro_banner_url', srvCfg.bannerImageUrl);
        }
      }

      const srvProjects = await fetchServerProjects();
      if (mounted && srvProjects && srvProjects.length > 0) {
        setProjects(srvProjects);
        localStorage.setItem('hkpro_projects', JSON.stringify(srvProjects));
      } else if (mounted && projects.length > 0) {
        saveServerProjects(projects);
      }

      let activeUsers = users;
      const srvUsers = await fetchServerUsers();
      if (mounted && srvUsers && srvUsers.length > 0) {
        activeUsers = srvUsers;
        setUsers(srvUsers);
        localStorage.setItem('hkpro_users', JSON.stringify(srvUsers));
      } else if (mounted && users.length > 0) {
        saveServerUsers(users);
      }

      const targetUrl = (srvCfg && srvCfg.webAppUrl) || webAppUrl;
      if (targetUrl && targetUrl.startsWith('http')) {
        try {
          const gsUsers = await fetchUsersFromGoogleSheets(targetUrl);
          if (mounted && gsUsers.success && gsUsers.data && gsUsers.data.length > 0) {
            const userMap = new Map<string, UserAccount>();
            activeUsers.forEach((u) => userMap.set(u.username.toLowerCase(), u));
            gsUsers.data.forEach((u) => {
              const key = u.username.toLowerCase();
              userMap.set(key, { ...(userMap.get(key) || {}), ...u });
            });
            const mergedUsers = Array.from(userMap.values());
            setUsers(mergedUsers);
            localStorage.setItem('hkpro_users', JSON.stringify(mergedUsers));
            saveServerUsers(mergedUsers);
          }
        } catch {}
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(async () => {
      const srvProjects = await fetchServerProjects();
      if (srvProjects && srvProjects.length > 0) {
        setProjects(srvProjects);
      }
      if (autoSync && webAppUrl) {
        performSync(true);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [autoSync, webAppUrl, performSync]);

  const handleToggleAutoSync = () => {
    const nextVal = !autoSync;
    setAutoSync(nextVal);
    setStoredAutoSync(nextVal);
    showToast(nextVal ? 'Auto-Sync aktif: data diperiksa setiap 30 detik.' : 'Auto-Sync dinonaktifkan.', 'info');
  };

  const handleSaveWebAppUrl = async (newUrl: string) => {
    setWebAppUrl(newUrl);
    setStoredWebAppUrl(newUrl);
    saveServerConfig(newUrl);

    if (newUrl) {
      setIsSyncing(true);
      const res = await fetchProjectsFromGoogleSheets(newUrl);
      setIsSyncing(false);
      if (res.success && res.data) {
        setProjects(res.data);
        saveServerProjects(res.data);
        setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
        showToast(`Tersambung ke Google Sheets HK! ${res.data.length} project berhasil ditarik.`, 'success');
        setIsSyncModalOpen(false);
      } else {
        showToast(res.message || 'Tersimpan, namun data gagal ditarik.', 'error');
      }
    } else {
      showToast('Koneksi Google Apps Script diputuskan. Berjalan dalam mode lokal terisolasi.', 'info');
      setIsSyncModalOpen(false);
    }
  };

  const handleSaveDriveFolderId = async (folderId: string) => {
    const cleanId = extractDriveFolderId(folderId);
    setDriveFolderId(cleanId);
    localStorage.setItem('hkpro_drive_folder', cleanId);
    await saveServerConfig(undefined, cleanId);
    showToast('Folder Google Drive HK tujuan foto berhasil disimpan!', 'success');
  };

  const handleSavePropertyBranding = async (newPropertyName: string, newBannerUrl: string) => {
    const cleanName = newPropertyName.trim() || 'Midtown Hotel Samarinda';
    setPropertyName(cleanName);
    setBannerImageUrl(newBannerUrl);
    localStorage.setItem('hkpro_property_name', cleanName);
    localStorage.setItem('hkpro_banner_url', newBannerUrl);
    await saveServerConfig(undefined, undefined, undefined, cleanName, newBannerUrl);
    showToast('Nama Property & Banner HK-PRO berhasil diperbarui!', 'success');
  };

  const handleSaveModuleLinks = async (
    links: Record<string, string>,
    sortOrder: SheetSortOrder,
    nextCustomModules: string[]
  ): Promise<boolean> => {
    try {
      setModuleSheetLinks(links);
      setSheetSortOrder(sortOrder);
      setCustomModules(nextCustomModules);
      localStorage.setItem('hkpro_module_sheet_links', JSON.stringify(links));
      localStorage.setItem('hkpro_sheet_sort_order', sortOrder);
      localStorage.setItem('hkpro_custom_modules', JSON.stringify(nextCustomModules));
      await saveServerConfig(undefined, undefined, undefined, undefined, undefined, {
        moduleSheetLinks: links,
        sheetSortOrder: sortOrder,
        customModules: nextCustomModules
      });
      return true;
    } catch {
      return false;
    }
  };

  const handleSaveAdminConfig = async (
    newUrl: string,
    newFolderId: string,
    newSpreadsheetUrl?: string,
    newPropertyName?: string,
    newBannerUrl?: string,
    extra?: {
      moduleSheetLinks?: Record<string, string>;
      sheetSortOrder?: SheetSortOrder;
      customModules?: string[];
    }
  ): Promise<boolean> => {
    try {
      setWebAppUrl(newUrl);
      setStoredWebAppUrl(newUrl);
      if (newSpreadsheetUrl !== undefined) {
        setSpreadsheetUrl(newSpreadsheetUrl);
        localStorage.setItem('hkpro_spreadsheet_url', newSpreadsheetUrl);
      }
      const cleanFolder = extractDriveFolderId(newFolderId);
      setDriveFolderId(cleanFolder);
      localStorage.setItem('hkpro_drive_folder', cleanFolder);

      if (extra?.moduleSheetLinks !== undefined) {
        setModuleSheetLinks(extra.moduleSheetLinks);
        localStorage.setItem('hkpro_module_sheet_links', JSON.stringify(extra.moduleSheetLinks));
      }
      if (extra?.sheetSortOrder) {
        setSheetSortOrder(extra.sheetSortOrder);
        localStorage.setItem('hkpro_sheet_sort_order', extra.sheetSortOrder);
      }
      if (extra?.customModules !== undefined) {
        setCustomModules(extra.customModules);
        localStorage.setItem('hkpro_custom_modules', JSON.stringify(extra.customModules));
      }

      if (newPropertyName !== undefined) {
        const cleanProp = newPropertyName.trim() || 'Midtown Hotel Samarinda';
        setPropertyName(cleanProp);
        localStorage.setItem('hkpro_property_name', cleanProp);
      }
      if (newBannerUrl !== undefined) {
        setBannerImageUrl(newBannerUrl);
        localStorage.setItem('hkpro_banner_url', newBannerUrl);
      }
      await saveServerConfig(newUrl, cleanFolder, newSpreadsheetUrl, newPropertyName, newBannerUrl, extra);
      showToast('Konfigurasi HK-PRO berhasil disimpan permanen!', 'success');
      return true;
    } catch (err: any) {
      showToast(`Gagal menyimpan konfigurasi: ${err.message}`, 'error');
      return false;
    }
  };

  // Auto-sync senyap di background ke Google Sheet modul terkait via Code.gs v2.0 (/api/gdrive/sync-sheet)
  const syncModuleSheetSilently = useCallback(
    (categoryName: string | undefined, latestProjects: HousekeepingProject[]) => {
      const targetWebApp = (webAppUrl || '').trim();
      const modKey = (categoryName || 'Lainnya').trim();
      const targetSheet = (moduleSheetLinks[modKey] || '').trim();
      if (!targetWebApp || !targetSheet || targetSheet.length < 10) return;

      const payload = buildModuleSyncPayload(
        modKey,
        latestProjects,
        targetSheet,
        sheetSortOrder,
        driveFolderId,
        customModules
      );
      syncModuleSheetViaProxy(targetWebApp, payload)
        .then((res) => {
          if (res.success) {
            setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
          }
        })
        .catch(() => {
          // Silent background sync: do not disrupt operator workflow
        });
    },
    [webAppUrl, moduleSheetLinks, sheetSortOrder, driveFolderId, customModules]
  );

  const handleSyncUsers = async () => {
    const targetUrl = webAppUrl || spreadsheetUrl;
    if (!targetUrl || !targetUrl.startsWith('http')) {
      showToast('URL Google Apps Script HK belum diisi.', 'error');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await fetchUsersFromGoogleSheets(targetUrl);
      if (res.success && res.data && res.data.length > 0) {
        const userMap = new Map<string, UserAccount>();
        users.forEach((u) => userMap.set(u.username.toLowerCase(), u));
        res.data.forEach((u) => {
          const key = u.username.toLowerCase();
          userMap.set(key, { ...(userMap.get(key) || {}), ...u });
        });
        const merged = Array.from(userMap.values());
        setUsers(merged);
        localStorage.setItem('hkpro_users', JSON.stringify(merged));
        await saveServerUsers(merged);
        setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
        showToast(`Berhasil menyinkronkan ${res.data.length} akun tim HK!`, 'success');
      } else {
        for (const u of users) {
          await saveUserToGoogleSheets(targetUrl, u);
        }
        setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
        showToast(`Berhasil mengunggah ${users.length} akun tim ke Google Spreadsheet HK!`, 'success');
      }
    } catch (err: any) {
      showToast(`Gagal sinkron akun: ${err.message}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    await performSync(false);
    await handleSyncUsers();
    setIsSyncing(false);
  };

  const handleManualImport = (importedProjects: HousekeepingProject[]) => {
    setProjects(importedProjects);
    saveServerProjects(importedProjects);
    setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
    showToast(`Berhasil mengimpor ${importedProjects.length} project housekeeping!`, 'success');
  };

  const handleImportCsv = async (importedProjects: HousekeepingProject[], mode: 'merge' | 'replace') => {
    let nextProjects: HousekeepingProject[] = [];

    if (mode === 'replace') {
      nextProjects = importedProjects;
      setProjects(importedProjects);
      showToast(`Mengganti data dengan ${importedProjects.length} project dari CSV.`, 'info');
    } else {
      const existingMap = new Map(projects.map((item) => [item.id, item]));
      importedProjects.forEach((item) => {
        existingMap.set(item.id, item);
      });
      nextProjects = Array.from(existingMap.values());
      setProjects(nextProjects);
      showToast(`Berhasil mengimpor & menggabungkan ${importedProjects.length} project!`, 'info');
    }

    saveServerProjects(nextProjects);

    if (webAppUrl && webAppUrl.startsWith('http')) {
      try {
        const batchRes = await batchSaveProjectsToGoogleSheets(
          webAppUrl,
          mode === 'replace' ? nextProjects : importedProjects
        );
        if (batchRes.success) {
          showToast('Data tersimpan di server & Google Sheets HK!', 'success');
          setLastSyncedAt(new Date().toLocaleTimeString('id-ID'));
        }
      } catch {}
    }
  };

  const { dueSoonCount, overdueCount } = React.useMemo(() => {
    let dueSoon = 0;
    let overdue = 0;
    projects.forEach((item) => {
      if (item.status === 'Selesai') return;
      const days = calculateRemainingDays(item.dueDate);
      if (days < 0) overdue++;
      else if (days <= PROJECT_ALERT_DAYS) dueSoon++;
    });
    return { dueSoonCount: dueSoon, overdueCount: overdue };
  }, [projects]);

  const handleAddProjectClick = () => {
    setEditingProject(null);
    setTemplatePrefill(null);
    setIsModalOpen(true);
  };

  const handleCreateFromTemplate = (tpl: HousekeepingTemplate) => {
    setEditingProject(null);
    setTemplatePrefill(tpl);
    setIsModalOpen(true);
  };

  const handleEditProjectClick = (project: HousekeepingProject) => {
    setTemplatePrefill(null);
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const handleSaveProject = async (
    data: Partial<HousekeepingProject>,
    fileData?: { name: string; size: string; base64: string }
  ) => {
    if (editingProject) {
      const prevCategory = editingProject.category;
      const updated = projects.map((item) => {
        if (item.id === editingProject.id) {
          return {
            ...item,
            ...data,
            fileName: fileData ? fileData.name : item.fileName,
            fileSize: fileData ? fileData.size : item.fileSize,
            updatedAt: new Date().toISOString()
          } as HousekeepingProject;
        }
        return item;
      });
      setProjects(updated);
      saveServerProjects(updated);
      showToast(`Project "${data.projectName}" berhasil diperbarui!`, 'success');

      const nextCategory = data.category || prevCategory;
      syncModuleSheetSilently(nextCategory, updated);
      if (prevCategory && prevCategory !== nextCategory) {
        syncModuleSheetSilently(prevCategory, updated);
      }

      if (webAppUrl && spreadsheetUrl) {
        saveProjectToGoogleSheets(webAppUrl, { ...data, id: editingProject.id });
      }
    } else {
      const newId = `HKP-2026-${String(projects.length + 1).padStart(3, '0')}`;
      const newItem: HousekeepingProject = {
        id: newId,
        projectName: data.projectName || 'Project Housekeeping Baru',
        areaCode: data.areaCode || 'Area Umum',
        category: data.category || 'Deep Cleaning Kamar',
        teamOrVendor: data.teamOrVendor || 'Tim Housekeeping',
        shift: data.shift || 'Shift Pagi',
        startDate: data.startDate || new Date().toISOString().slice(0, 10),
        dueDate: data.dueDate || new Date().toISOString().slice(0, 10),
        priority: data.priority || 'Sedang',
        progressPercent: data.progressPercent ?? 0,
        checklist: data.checklist || [],
        picName: data.picName || 'Supervisor HK',
        picEmail: data.picEmail || 'hk.spv@midtownhotel.co.id',
        fileUrl: data.fileUrl || '',
        afterFileUrl: data.afterFileUrl || '',
        fileName: fileData ? fileData.name : data.fileName || '',
        fileSize: fileData ? fileData.size : '',
        status: data.status || 'Belum Dikerjakan',
        notes: data.notes || '',
        lastNotifSent: '-',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const nextList = [newItem, ...projects];
      setProjects(nextList);
      saveServerProjects(nextList);
      showToast(`Project baru "${newItem.projectName}" berhasil dibuat!`, 'success');

      syncModuleSheetSilently(newItem.category, nextList);

      if (webAppUrl && spreadsheetUrl) {
        saveProjectToGoogleSheets(webAppUrl, newItem);
      }
    }
  };

  const handleToggleChecklistItem = (projectId: string, itemId: string) => {
    let changedCategory: string | undefined;
    const updated = projects.map((proj) => {
      if (proj.id !== projectId || !proj.checklist) return proj;
      changedCategory = proj.category;
      const nextChecklist = proj.checklist.map((c) =>
        c.id === itemId ? { ...c, done: !c.done } : c
      );
      const nextPct = computeChecklistProgress(nextChecklist, proj.progressPercent);
      let nextStatus = proj.status;
      if (nextPct === 100 && proj.status !== 'Selesai') {
        nextStatus = 'Menunggu QC';
      } else if (nextPct > 0 && nextPct < 100 && proj.status === 'Belum Dikerjakan') {
        nextStatus = 'Dalam Proses';
      }
      return {
        ...proj,
        checklist: nextChecklist,
        progressPercent: nextPct,
        status: nextStatus,
        updatedAt: new Date().toISOString()
      };
    });
    setProjects(updated);
    saveServerProjects(updated);
    if (changedCategory) {
      syncModuleSheetSilently(changedCategory, updated);
    }
  };

  const handleDeleteProject = (project: HousekeepingProject) => {
    if (currentUser?.role !== 'Admin') {
      showToast('Hanya Executive Housekeeper (Admin) yang dapat menghapus project!', 'error');
      return;
    }
    setDeletingProject(project);
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    setIsDeleting(true);
    const targetId = deletingProject.id;
    const targetName = deletingProject.projectName;
    const targetCategory = deletingProject.category;

    const remainingProjects = projects.filter((p) => p.id !== targetId);
    setProjects(remainingProjects);
    deleteServerProject(targetId);
    showToast(`Project "${targetName}" berhasil dihapus.`, 'info');

    syncModuleSheetSilently(targetCategory, remainingProjects);

    if (webAppUrl && spreadsheetUrl) {
      try {
        await deleteProjectFromGoogleSheets(webAppUrl, targetId);
      } catch (err) {
        console.error('Failed to delete on Google Sheets', err);
      }
    }

    setIsDeleting(false);
    setDeletingProject(null);
  };

  const handleSendManualReminder = (project: HousekeepingProject) => {
    setManualEmailItem(project);
  };

  const executeSendManualEmail = () => {
    if (!manualEmailItem) return;

    const updated = projects.map((item) => {
      if (item.id === manualEmailItem.id) {
        return {
          ...item,
          lastNotifSent: new Date().toISOString().slice(0, 16).replace('T', ' ')
        };
      }
      return item;
    });
    setProjects(updated);
    saveServerProjects(updated);
    showToast(`Pengingat jadwal berhasil dikirim ke ${manualEmailItem.picEmail}!`, 'success');
    setManualEmailItem(null);
  };

  const handleAddUser = (newUser: Omit<UserAccount, 'id'>) => {
    const id = `usr-hk-${Date.now()}`;
    const userWithId: UserAccount = { id, ...newUser };
    const nextUsers = [...users, userWithId];
    setUsers(nextUsers);
    localStorage.setItem('hkpro_users', JSON.stringify(nextUsers));
    saveServerUsers(nextUsers);

    if (webAppUrl && webAppUrl.startsWith('http')) {
      saveUserToGoogleSheets(webAppUrl, userWithId);
    }
    showToast(`Akun @${newUser.username} (${newUser.role}) berhasil ditambahkan!`, 'success');
  };

  const handleUpdateUser = (id: string, updated: Partial<UserAccount>) => {
    const nextUsers = users.map((u) => (u.id === id ? { ...u, ...updated } : u));
    setUsers(nextUsers);
    localStorage.setItem('hkpro_users', JSON.stringify(nextUsers));
    saveServerUsers(nextUsers);

    const targetUser = nextUsers.find((u) => u.id === id);
    if (targetUser && webAppUrl && webAppUrl.startsWith('http')) {
      saveUserToGoogleSheets(webAppUrl, targetUser);
    }
    showToast('Data akun tim berhasil diperbarui.', 'success');
  };

  const handleDeleteUser = (id: string) => {
    const nextUsers = users.filter((u) => u.id !== id);
    setUsers(nextUsers);
    localStorage.setItem('hkpro_users', JSON.stringify(nextUsers));
    saveServerUsers(nextUsers);
    showToast('Akun tim berhasil dihapus.', 'info');
  };

  const handleLogout = () => {
    localStorage.removeItem('hkpro_user');
    setCurrentUser(null);
    setActiveTab('home');
    setTabStack(['home']);
    tabStackRef.current = ['home'];
    showToast('Anda telah keluar dari HK-PRO.', 'info');
  };

  const handleLoginSuccess = (user: UserAccount) => {
    localStorage.setItem('hkpro_user', JSON.stringify(user));
    setCurrentUser(user);
    setActiveTab('home');
    setTabStack(['home']);
    tabStackRef.current = ['home'];
    showToast(`Selamat datang di HK-PRO, ${user.fullName || user.username}!`, 'success');
  };

  const handleResetData = () => {
    if (confirm('Reset seluruh data Project Housekeeping dan tim ke contoh awal HK-PRO?')) {
      setProjects(INITIAL_PROJECTS);
      setUsers(INITIAL_USERS);
      localStorage.setItem('hkpro_projects', JSON.stringify(INITIAL_PROJECTS));
      localStorage.setItem('hkpro_users', JSON.stringify(INITIAL_USERS));
      saveServerProjects(INITIAL_PROJECTS);
      saveServerUsers(INITIAL_USERS);
      showToast('Data contoh HK-PRO berhasil dipulihkan.', 'info');
    }
  };

  const toastBanner = toast ? (
    <div className="fixed bottom-20 sm:bottom-6 inset-x-4 sm:inset-x-auto sm:right-5 z-50 flex justify-center sm:justify-end pointer-events-none">
      <div
        className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold max-w-md ${
          toast.type === 'success'
            ? 'bg-slate-900 text-emerald-400 border-emerald-500/40'
            : toast.type === 'error'
            ? 'bg-slate-900 text-rose-400 border-rose-500/40'
            : 'bg-slate-900 text-teal-300 border-teal-500/40'
        }`}
      >
        {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
        {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />}
        {toast.type === 'info' && <Info className="w-4 h-4 text-teal-400 flex-shrink-0" />}
        <span>{toast.message}</span>
        <button onClick={() => setToast(null)} className="ml-2 text-slate-400 hover:text-white cursor-pointer">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  ) : null;

  if (!currentUser) {
    return (
      <>
        {toastBanner}
        <LoginView
          users={users}
          webAppUrl={webAppUrl}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={handleAddUser}
        />
      </>
    );
  }

  const syncStatusObject: SyncStatus = {
    isConnected: Boolean(webAppUrl && webAppUrl.trim().length > 0),
    webAppUrl,
    lastSyncedAt,
    isLoading: isSyncing,
    errorMessage: syncError,
    autoSync
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 antialiased selection:bg-[#0b3b3c] selection:text-white">
      {toastBanner}

      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={handleNavigateTab}
        onLogout={handleLogout}
        dueSoonCount={dueSoonCount}
        overdueCount={overdueCount}
        syncStatus={syncStatusObject}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onManualSync={() => performSync(false)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6 pb-28">
        {activeTab === 'home' && (
          <HomeDashboardView
            projects={projects}
            currentUser={currentUser}
            syncStatus={syncStatusObject}
            propertyName={propertyName}
            bannerImageUrl={bannerImageUrl}
            onSavePropertyBranding={handleSavePropertyBranding}
            onSelectProject={(project) => {
              setTemplatePrefill(null);
              setEditingProject(project);
              setIsModalOpen(true);
            }}
            onCreateFromTemplate={handleCreateFromTemplate}
            onNavigateTab={handleNavigateTab}
            onOpenSyncModal={() => setIsSyncModalOpen(true)}
            onManualSync={() => performSync(false)}
          />
        )}

        {activeTab === 'projects' && (
          <GoogleSyncBar
            syncStatus={syncStatusObject}
            onOpenSyncModal={() => setIsSyncModalOpen(true)}
            onManualSync={() => performSync(false)}
            onToggleAutoSync={handleToggleAutoSync}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectTable
            projects={projects}
            currentUser={currentUser}
            availableModules={activeModules}
            onAddProject={handleAddProjectClick}
            onEditProject={handleEditProjectClick}
            onDeleteProject={handleDeleteProject}
            onSendManualReminder={handleSendManualReminder}
            onToggleChecklistItem={handleToggleChecklistItem}
            onRefreshData={() => performSync(false)}
            onImportCsv={handleImportCsv}
            isSyncing={isSyncing}
            defaultFilter={tableFilter}
          />
        )}

        {activeTab === 'reminder-simulator' && (
          <EmailSimulatorView
            projects={projects}
            adminEmail={currentUser.email || 'hk.admin@midtownhotel.co.id'}
            onUpdateProjects={(updated) => {
              setProjects(updated);
              saveServerProjects(updated);
            }}
          />
        )}

        {activeTab === 'users' && currentUser.role === 'Admin' && (
          <UserManagementView
            users={users}
            currentUser={currentUser}
            projects={projects}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            webAppUrl={webAppUrl}
            spreadsheetUrl={spreadsheetUrl}
            driveFolderId={driveFolderId}
            moduleSheetLinks={moduleSheetLinks}
            sheetSortOrder={sheetSortOrder}
            customModules={customModules}
            propertyName={propertyName}
            bannerImageUrl={bannerImageUrl}
            onSaveConfig={handleSaveAdminConfig}
            onSaveModuleLinks={handleSaveModuleLinks}
            onNavigateCodeExport={() => handleNavigateTab('code-export')}
            isSyncing={isSyncing}
            lastSyncedAt={lastSyncedAt}
            projectCount={projects.length}
          />
        )}

        {activeTab === 'code-export' && (
          <CodeExportView
            initialSpreadsheetUrl={spreadsheetUrl || webAppUrl}
            initialDriveFolderId={driveFolderId}
          />
        )}
      </main>

      <ProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveProject}
        editProject={editingProject}
        templatePrefill={templatePrefill}
        availableModules={activeModules}
        webAppUrl={webAppUrl}
        driveFolderId={driveFolderId}
        onSaveDriveFolderId={handleSaveDriveFolderId}
        isAdmin={currentUser?.role === 'Admin'}
      />

      <DeleteConfirmationModal
        isOpen={!!deletingProject}
        project={deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      <GoogleSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        webAppUrl={webAppUrl}
        driveFolderId={driveFolderId}
        onSaveUrl={handleSaveWebAppUrl}
        onSaveDriveFolder={handleSaveDriveFolderId}
        onManualImport={handleManualImport}
      />

      {manualEmailItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center gap-3 text-amber-600 mb-3">
              <div className="p-2 bg-amber-100 rounded-xl">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Kirim Pengingat Jadwal Manual?</h3>
                <p className="text-xs text-slate-500">Pengingat penyelesaian project Housekeeping</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 my-4">
              <div>
                <span className="text-slate-500">Project:</span>{' '}
                <strong className="text-slate-900">{manualEmailItem.projectName}</strong>
              </div>
              <div>
                <span className="text-slate-500">Area:</span>{' '}
                <span className="font-semibold text-slate-800">{manualEmailItem.areaCode}</span>
              </div>
              <div>
                <span className="text-slate-500">Penerima (PIC):</span>{' '}
                <strong className="text-teal-700">{manualEmailItem.picEmail}</strong> ({manualEmailItem.picName})
              </div>
              <div>
                <span className="text-slate-500">Tembusan (CC):</span>{' '}
                <code className="text-slate-700">{currentUser.email || 'hk.admin@midtownhotel.co.id'}</code>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setManualEmailItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeSendManualEmail}
                className="px-5 py-2 text-xs font-bold text-white bg-[#0b3b3c] hover:bg-[#0f4c4c] rounded-lg shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim Pengingat</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 mt-12 py-4 mb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#0b3b3c]">HK-PRO</span>
            <span>&bull;</span>
            <span>Housekeeping Project &amp; Preventive Maintenance Hub</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleResetData}
              title="Reset contoh project ke bawaan awal"
              className="text-slate-400 hover:text-slate-600 flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Contoh HK</span>
            </button>
            <span>&bull;</span>
            <span className="text-emerald-700 font-medium">Database Terisolasi &amp; Aman</span>
          </div>
        </div>
      </footer>

      <BottomNav
        activeTab={activeTab}
        setActiveTab={handleNavigateTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onResetData={handleResetData}
      />
    </div>
  );
}
