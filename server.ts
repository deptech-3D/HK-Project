import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_PROJECTS, INITIAL_USERS } from './src/data/initialData';
import { normalizeDateToISO, calculateRemainingDays } from './src/utils/projectUtils';

function normalizeDbProjects(list: any[]): any[] {
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    const cleanStart = normalizeDateToISO(item.startDate);
    const cleanDue = normalizeDateToISO(item.dueDate);
    return {
      ...item,
      startDate: cleanStart,
      dueDate: cleanDue,
      remainingDays: calculateRemainingDays(cleanDue)
    };
  });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DATA_FILE = path.join(__dirname, 'server-db.json');

function loadDb() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed.projects)) {
        return parsed;
      }
    } catch {
      // fallback to clean initial db
    }
  }
  const initialDb = {
    projects: INITIAL_PROJECTS,
    users: INITIAL_USERS,
    webAppUrl: '',
    driveFolderId: '',
    spreadsheetUrl: '',
    propertyName: 'Midtown Hotel Samarinda',
    bannerImageUrl: '',
    lastUpdated: new Date().toISOString()
  };
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to init db file', err);
  }
  return initialDb;
}

function saveDb(db: any) {
  db.lastUpdated = new Date().toISOString();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write db file', err);
  }
}

const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(express.json({ limit: '25mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));
app.use(express.static(path.join(__dirname, 'public')));

// Projects API
app.get('/api/projects', (_req, res) => {
  const db = loadDb();
  const normalized = normalizeDbProjects(db.projects || []);
  db.projects = normalized;
  saveDb(db);
  res.json({ success: true, data: normalized });
});

app.post('/api/projects', (req, res) => {
  const db = loadDb();
  const nextProjects = req.body.projects;
  if (Array.isArray(nextProjects)) {
    db.projects = normalizeDbProjects(nextProjects);
    saveDb(db);
    return res.json({ success: true, count: db.projects.length });
  }
  res.status(400).json({ success: false, message: 'Invalid projects data' });
});

app.delete('/api/projects/:id', (req, res) => {
  const db = loadDb();
  const id = req.params.id;
  db.projects = (db.projects || []).filter((p: any) => p.id !== id);
  saveDb(db);
  res.json({ success: true, message: 'Deleted successfully' });
});

// Users API
app.get('/api/users', (_req, res) => {
  const db = loadDb();
  const rawUsers = db.users && Array.isArray(db.users) && db.users.length > 0 ? db.users : INITIAL_USERS;
  res.json({ success: true, data: rawUsers });
});

app.post('/api/users', (req, res) => {
  const db = loadDb();
  const nextUsers = req.body.users;
  if (Array.isArray(nextUsers)) {
    db.users = nextUsers;
    saveDb(db);
    return res.json({ success: true, count: db.users.length });
  }
  res.status(400).json({ success: false, message: 'Invalid users array' });
});

app.get('/api/config', (_req, res) => {
  const db = loadDb();
  res.json({
    success: true,
    webAppUrl: db.webAppUrl || '',
    spreadsheetUrl: db.spreadsheetUrl || '',
    driveFolderId: db.driveFolderId || '',
    propertyName: db.propertyName || 'Midtown Hotel Samarinda',
    bannerImageUrl: db.bannerImageUrl || '',
    lastUpdated: db.lastUpdated
  });
});

app.post('/api/config', (req, res) => {
  const db = loadDb();
  if (req.body.webAppUrl !== undefined) db.webAppUrl = req.body.webAppUrl;
  if (req.body.spreadsheetUrl !== undefined) db.spreadsheetUrl = req.body.spreadsheetUrl;
  if (req.body.driveFolderId !== undefined) db.driveFolderId = req.body.driveFolderId;
  if (req.body.propertyName !== undefined) db.propertyName = req.body.propertyName;
  if (req.body.bannerImageUrl !== undefined) db.bannerImageUrl = req.body.bannerImageUrl;
  saveDb(db);
  res.json({
    success: true,
    webAppUrl: db.webAppUrl || '',
    spreadsheetUrl: db.spreadsheetUrl || '',
    driveFolderId: db.driveFolderId || '',
    propertyName: db.propertyName || 'Midtown Hotel Samarinda',
    bannerImageUrl: db.bannerImageUrl || ''
  });
});

app.post('/api/upload', (req, res) => {
  try {
    const { fileName, base64Data } = req.body;
    if (!base64Data) {
      return res.status(400).json({ success: false, message: 'No file data received' });
    }
    const cleanBase64 = base64Data.replace(/^data:.*?;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const ext = path.extname(fileName || '') || '.jpg';
    const safeName = `hk-photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const filePath = path.join(UPLOADS_DIR, safeName);
    fs.writeFileSync(filePath, buffer);
    res.json({
      success: true,
      fileUrl: `/uploads/${safeName}`,
      fileName: safeName
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

function parseCSV(text: string): string[][] {
  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
      currentRow.push(currentField.trim());
      if (currentRow.some(c => c.length > 0)) {
        lines.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(c => c.length > 0)) {
      lines.push(currentRow);
    }
  }

  return lines;
}

function parseRowsToProjects(rows: string[][]): any[] {
  const isHeader = rows[0]?.some(cell =>
    cell.toLowerCase().includes('project') ||
    cell.toLowerCase().includes('area') ||
    cell.toLowerCase().includes('id')
  );
  const dataRows = isHeader ? rows.slice(1) : rows;

  return dataRows
    .map((r, idx) => {
      const getVal = (col: number) => (r[col] || '').trim();
      const cleanStart = normalizeDateToISO(getVal(5));
      const cleanDue = normalizeDateToISO(getVal(6));
      const remDays = calculateRemainingDays(cleanDue);
      const progressNum = parseInt(getVal(9) || '0', 10);

      return {
        id: getVal(0) || `HKP-SHT-${idx + 1}`,
        projectName: getVal(1) || `Project Housekeeping ${idx + 1}`,
        areaCode: getVal(2) || 'Area Umum',
        category: getVal(3) || 'Deep Cleaning Kamar',
        teamOrVendor: getVal(4) || 'Tim Housekeeping',
        startDate: cleanStart,
        dueDate: cleanDue,
        remainingDays: remDays,
        priority: getVal(8) || 'Sedang',
        progressPercent: isNaN(progressNum) ? 0 : Math.min(100, Math.max(0, progressNum)),
        picName: getVal(10) || 'Supervisor HK',
        picEmail: getVal(11) || 'hk.admin@midtownhotel.co.id',
        fileUrl: getVal(12) || '',
        status: getVal(13) || 'Belum Dikerjakan',
        notes: getVal(14) || '',
        lastNotifSent: getVal(15) || '-'
      };
    })
    .filter(item => item.projectName && !item.projectName.toLowerCase().includes('nama_project'));
}

function parseGvizToProjects(rows: any[]): any[] {
  return rows
    .map((r, idx) => {
      const c = r.c || [];
      const getVal = (i: number) => {
        if (!c[i] || c[i].v === null || c[i].v === undefined) return '';
        return String(c[i].f || c[i].v).trim();
      };

      const cleanStart = normalizeDateToISO(getVal(5));
      const cleanDue = normalizeDateToISO(getVal(6));
      const remDays = calculateRemainingDays(cleanDue);
      const progressNum = parseInt(getVal(9) || '0', 10);

      return {
        id: getVal(0) || `HKP-SHT-${idx + 1}`,
        projectName: getVal(1) || `Project ${idx + 1}`,
        areaCode: getVal(2) || 'Area Umum',
        category: getVal(3) || 'Deep Cleaning Kamar',
        teamOrVendor: getVal(4) || 'Tim Housekeeping',
        startDate: cleanStart,
        dueDate: cleanDue,
        remainingDays: remDays,
        priority: getVal(8) || 'Sedang',
        progressPercent: isNaN(progressNum) ? 0 : Math.min(100, Math.max(0, progressNum)),
        picName: getVal(10) || 'Supervisor HK',
        picEmail: getVal(11) || 'hk.admin@midtownhotel.co.id',
        fileUrl: getVal(12) || '',
        status: getVal(13) || 'Belum Dikerjakan',
        notes: getVal(14) || '',
        lastNotifSent: getVal(15) || '-'
      };
    })
    .filter(item => item.projectName && item.projectName !== 'Nama_Project');
}

app.post('/api/sync/fetch-projects', async (req, res) => {
  const db = loadDb();
  const inputUrl = (req.body.url || db.spreadsheetUrl || db.webAppUrl || '').trim();

  if (!inputUrl) {
    return res.status(400).json({
      success: false,
      message: 'URL Google Apps Script atau Google Spreadsheet untuk HK-PRO belum dimasukkan.'
    });
  }

  const sheetMatch = inputUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (sheetMatch) {
    const sheetId = sheetMatch[1];
    try {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&sheet=Data_Project_HK`;
      const csvResp = await fetch(csvUrl, { redirect: 'follow' });
      const csvText = await csvResp.text();

      if (csvText.includes('<html') || csvText.includes('ServiceLogin') || csvText.includes('accounts.google.com')) {
        return res.json({
          success: false,
          errorType: 'SPREADSHEET_RESTRICTED',
          message: 'Google Spreadsheet masih berstatus "Dibatasi" (Private). Ubah Akses Umum menjadi "Siapa saja yang memiliki link" -> Viewer.'
        });
      }

      const rows = parseCSV(csvText);
      if (rows.length > 1) {
        const projects = parseRowsToProjects(rows);
        if (projects.length > 0) {
          db.projects = projects;
          db.lastUpdated = new Date().toISOString();
          saveDb(db);
          return res.json({ success: true, data: projects, source: 'spreadsheet-csv' });
        }
      }

      const defaultCsvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
      const defCsvResp = await fetch(defaultCsvUrl, { redirect: 'follow' });
      const defCsvText = await defCsvResp.text();
      if (!defCsvText.includes('<html') && !defCsvText.includes('ServiceLogin')) {
        const defRows = parseCSV(defCsvText);
        if (defRows.length > 1) {
          const projects = parseRowsToProjects(defRows);
          if (projects.length > 0) {
            db.projects = projects;
            db.lastUpdated = new Date().toISOString();
            saveDb(db);
            return res.json({ success: true, data: projects, source: 'spreadsheet-csv-default' });
          }
        }
      }

      const gvizUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json`;
      const gvizResp = await fetch(gvizUrl, { redirect: 'follow' });
      const gvizText = await gvizResp.text();
      if (gvizText.includes('{') && gvizText.includes('}')) {
        const jsonStart = gvizText.indexOf('{');
        const jsonEnd = gvizText.lastIndexOf('}');
        const parsed = JSON.parse(gvizText.substring(jsonStart, jsonEnd + 1));
        const gvizRows = parsed?.table?.rows;
        if (Array.isArray(gvizRows) && gvizRows.length > 0) {
          const projects = parseGvizToProjects(gvizRows);
          if (projects.length > 0) {
            db.projects = projects;
            db.lastUpdated = new Date().toISOString();
            saveDb(db);
            return res.json({ success: true, data: projects, source: 'spreadsheet-gviz' });
          }
        }
      }

      return res.json({
        success: true,
        data: [],
        message: 'Spreadsheet berhasil diakses, namun belum ada baris data pada sheet Data_Project_HK.'
      });
    } catch (err: any) {
      return res.json({
        success: false,
        message: `Gagal membaca Google Spreadsheet: ${err.message}`
      });
    }
  }

  try {
    const separator = inputUrl.includes('?') ? '&' : '?';
    const targetUrl = `${inputUrl}${separator}action=getProjects&t=${Date.now()}`;
    const resp = await fetch(targetUrl, { redirect: 'follow' });
    const text = await resp.text();

    if (text.includes('GANTI_DENGAN_SPREADSHEET_ID') || text.includes('Illegal spreadsheet id')) {
      return res.json({
        success: false,
        errorType: 'APPS_SCRIPT_TEMPLATE_ID',
        message: 'Google Apps Script masih berisi template SPREADSHEET_ID. Salin kode dari tab Kode & Panduan lalu Deploy Versi Baru.'
      });
    }

    try {
      const data = JSON.parse(text);
      if (data && data.success && Array.isArray(data.data)) {
        const normalized = normalizeDbProjects(data.data);
        db.projects = normalized;
        db.lastUpdated = new Date().toISOString();
        saveDb(db);
        return res.json({ success: true, data: normalized, source: 'apps-script' });
      } else if (Array.isArray(data)) {
        const normalized = normalizeDbProjects(data);
        db.projects = normalized;
        db.lastUpdated = new Date().toISOString();
        saveDb(db);
        return res.json({ success: true, data: normalized, source: 'apps-script-array' });
      }
      return res.json({ success: false, message: data.message || 'Format data dari Apps Script tidak dikenali.' });
    } catch {
      return res.json({ success: false, message: 'Apps Script mengembalikan respon non-JSON. Pastikan Web App di-deploy dengan akses Anyone.' });
    }
  } catch (err: any) {
    return res.json({ success: false, message: `Koneksi ke Apps Script gagal: ${err.message}` });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const server = http.createServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true' ? { server } : false
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
