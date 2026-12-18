export const CODE_GS_TEMPLATE = `/**
 * =========================================================================
 * HK-PRO - HOUSEKEEPING PROJECT & PREVENTIVE MAINTENANCE HUB
 * Google Apps Script Bridge v2.0 (Google Sheets Per Modul + Google Drive)
 * Tanpa Google Cloud OAuth - Zona Waktu WITA (Asia/Makassar)
 * =========================================================================
 */

const CONFIG = {
  // Versi Bridge Apps Script
  VERSION: '2.0',

  // ID Folder Google Drive BARU khusus Foto Dokumentasi & Temuan Housekeeping
  DRIVE_FOLDER_ID: 'GANTI_DENGAN_FOLDER_ID_DRIVE_HK_ANDA',

  // Opsional: ID Spreadsheet default jika menjalankan single-sheet atau trigger email
  SPREADSHEET_ID: 'GANTI_DENGAN_SPREADSHEET_ID_HK_ANDA',

  // Email Executive Housekeeper / Admin untuk tembusan (CC) pengingat
  ADMIN_EMAIL: 'hk.admin@midtownhotel.co.id',

  // Nama Sheet default pada mode single-sheet
  SHEET_PROJECTS: 'Data_Project_HK',
  SHEET_USERS: 'Users',

  // Zona Waktu Default Indonesia Tengah (WITA)
  TIMEZONE: 'Asia/Makassar',

  // Ambang batas pengingat jadwal (H-14 = 14 hari sebelum target selesai)
  REMINDER_DAYS_THRESHOLD: 14
};

function getAppSpreadsheet(overrideId) {
  if (overrideId && String(overrideId).trim().length > 10) {
    var clean = String(overrideId).trim();
    var m = clean.match(/\\/spreadsheets\\/d\\/([a-zA-Z0-9-_]+)/);
    var finalId = m ? m[1] : clean;
    return SpreadsheetApp.openById(finalId);
  }

  try {
    var activeSs = SpreadsheetApp.getActiveSpreadsheet();
    if (activeSs && activeSs.getId()) {
      return activeSs;
    }
  } catch (err) {}

  var id = CONFIG.SPREADSHEET_ID;
  if (id && id !== 'GANTI_DENGAN_SPREADSHEET_ID_HK_ANDA' && String(id).trim().length > 10) {
    return SpreadsheetApp.openById(String(id).trim());
  }

  throw new Error('Spreadsheet ID tujuan belum diberikan atau belum diatur di Code.gs v2.0.');
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action) {
    var action = e.parameter.action;
    var result = { success: false, message: 'Action tidak dikenal' };

    if (action === 'ping' || action === 'version') {
      result = {
        success: true,
        version: CONFIG.VERSION,
        bridge: 'HK-PRO Google Drive & Sheets Bridge v2.0',
        timezone: CONFIG.TIMEZONE,
        driveFolderId: CONFIG.DRIVE_FOLDER_ID,
        capabilities: ['sync_pm_table', 'uploadFileToDrive', 'getProjects', 'saveProjectData', 'deleteProject'],
        timestamp: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss') + ' WITA'
      };
    } else if (action === 'getProjects') {
      result = getProjects(e.parameter.spreadsheetId);
    } else if (action === 'getUsers') {
      result = getUsers();
    } else if (action === 'checkLogin') {
      result = checkLogin(e.parameter.username, e.parameter.password);
    } else if (action === 'deleteProject') {
      result = deleteProject(e.parameter.id);
    } else if (action === 'triggerReminder') {
      result = sendProjectReminder();
    }

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .setTitle('HK-PRO - Bridge Google Sheets & Drive v2.0')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      version: CONFIG.VERSION,
      message: 'HK-PRO Code.gs v2.0 Aktif (Jembatan Drive + Multi-Sheet Siap).'
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    var postData = {};
    if (e && e.postData && e.postData.contents) {
      try {
        postData = JSON.parse(e.postData.contents);
      } catch (err) {
        postData = e.parameter || {};
      }
    } else if (e && e.parameter) {
      postData = e.parameter;
    }

    var action = postData.action || (e && e.parameter && e.parameter.action);
    var result = { success: false, message: 'Action POST tidak dikenal' };

    if (action === 'sync_pm_table') {
      result = syncModuleTableV2(postData);
    } else if (action === 'ping' || action === 'version') {
      result = {
        success: true,
        version: CONFIG.VERSION,
        bridge: 'HK-PRO Google Drive & Sheets Bridge v2.0',
        capabilities: ['sync_pm_table', 'uploadFileToDrive', 'getProjects', 'saveProjectData', 'deleteProject'],
        timestamp: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss') + ' WITA'
      };
    } else if (action === 'saveProjectData') {
      result = saveProjectData(postData.projectData || postData);
    } else if (action === 'batchSaveProjects') {
      result = batchSaveProjects(postData.projects || postData.data || []);
    } else if (action === 'deleteProject') {
      result = deleteProject(postData.id || (e && e.parameter && e.parameter.id));
    } else if (action === 'uploadFileToDrive') {
      result = uploadFileToDrive(postData.base64Data, postData.fileName, postData.mimeType, postData.folderId);
    } else if (action === 'checkLogin') {
      result = checkLogin(postData.username, postData.password);
    } else if (action === 'saveUser') {
      result = saveUser(postData.userData || postData);
    }

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, message: 'Error server: ' + err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Mengubah string tanggal YYYY-MM-DD / DD/MM/YYYY menjadi objek Date asli zona WITA
 */
function parseToRealWitaDate(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return val;
  }
  var str = String(val).trim();
  if (!str || str === '-') return '';

  // Match ISO YYYY-MM-DD
  var iso = str.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/);
  if (iso) {
    var y = parseInt(iso[1], 10);
    var m = parseInt(iso[2], 10) - 1;
    var d = parseInt(iso[3], 10);
    return new Date(y, m, d, 8, 0, 0);
  }

  // Match DD/MM/YYYY
  var dmy = str.match(/^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/);
  if (dmy) {
    return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10), 8, 0, 0);
  }

  return str;
}

/**
 * Engine Utama Code.gs v2.0: Menulis & memformat Sheet per modul secara otomatis
 * - Menulis kolom tanggal sebagai objek Date asli dengan format dd"/"mm"/"yyyy (WITA)
 * - Header ditebalkan, berwarna #0b3b3c, dibekukan (setFrozenRows(1))
 * - Garis tabel solid, warna selang-seling rapi, lebar kolom otomatis
 * - Filter Klik aktif (fullRange.createFilter())
 */
function syncModuleTableV2(payload) {
  try {
    var ss = getAppSpreadsheet(payload.spreadsheetId || payload.spreadsheetUrl);
    var sheetName = String(payload.sheetName || CONFIG.SHEET_PROJECTS).slice(0, 95);
    var headers = Array.isArray(payload.headers) ? payload.headers : [];
    var rows = Array.isArray(payload.rows) ? payload.rows : [];
    var dateCols = Array.isArray(payload.dateColumnIndices) ? payload.dateColumnIndices : [];

    if (headers.length === 0) {
      return { success: false, version: CONFIG.VERSION, message: 'Header kolom tidak boleh kosong.' };
    }

    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    // Lepas filter lama sebelum menulis ulang agar tidak bentrok
    var existingFilter = sheet.getFilter();
    if (existingFilter) {
      existingFilter.remove();
    }

    // Bersihkan isi & format lama di tab modul
    sheet.clearContents();
    sheet.clearFormats();

    var numCols = headers.length;

    // Tulis & format Baris 1 (Header)
    var headerRange = sheet.getRange(1, 1, 1, numCols);
    headerRange.setValues([headers]);
    headerRange
      .setBackground('#0b3b3c')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setFontSize(10)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setWrap(true);
    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);

    // Konversi baris data + objek Date asli untuk kolom tanggal
    var formattedRows = [];
    for (var r = 0; r < rows.length; r++) {
      var srcRow = Array.isArray(rows[r]) ? rows[r] : [];
      var outRow = [];
      for (var c = 0; c < numCols; c++) {
        var cellVal = c < srcRow.length ? srcRow[c] : '';
        if (dateCols.indexOf(c) !== -1) {
          outRow.push(parseToRealWitaDate(cellVal));
        } else {
          outRow.push(cellVal === null || cellVal === undefined ? '' : cellVal);
        }
      }
      formattedRows.push(outRow);
    }

    if (formattedRows.length > 0) {
      var dataRange = sheet.getRange(2, 1, formattedRows.length, numCols);
      dataRange.setValues(formattedRows);
      dataRange
        .setVerticalAlignment('middle')
        .setFontSize(10)
        .setWrap(true);

      // Warna selang-seling baris data
      var bgColors = [];
      for (var rIdx = 0; rIdx < formattedRows.length; rIdx++) {
        var rowBg = rIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
        var rowArr = [];
        for (var cIdx = 0; cIdx < numCols; cIdx++) {
          rowArr.push(rowBg);
        }
        bgColors.push(rowArr);
      }
      dataRange.setBackgrounds(bgColors);

      // Format kolom tanggal sebagai dd"/"mm"/"yyyy
      for (var dIdx = 0; dIdx < dateCols.length; dIdx++) {
        var col1Based = Number(dateCols[dIdx]) + 1;
        if (col1Based >= 1 && col1Based <= numCols) {
          sheet.getRange(2, col1Based, formattedRows.length, 1)
            .setNumberFormat('dd"/"mm"/"yyyy')
            .setHorizontalAlignment('center');
        }
      }

      // Rata tengah kolom No (kolom 1)
      sheet.getRange(2, 1, formattedRows.length, 1).setHorizontalAlignment('center');
    }

    // Garis tabel (border) & Filter Klik pada seluruh area tabel
    var totalRows = Math.max(1, formattedRows.length + 1);
    var fullRange = sheet.getRange(1, 1, totalRows, numCols);
    fullRange.setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);

    // Aktifkan Filter Klik pada Baris Header
    fullRange.createFilter();

    // Atur lebar kolom otomatis rapi dengan batas aman
    for (var col = 1; col <= numCols; col++) {
      sheet.autoResizeColumn(col);
      var currentW = sheet.getColumnWidth(col);
      if (col === 1) {
        sheet.setColumnWidth(col, Math.max(52, Math.min(currentW + 12, 80)));
      } else {
        sheet.setColumnWidth(col, Math.max(115, Math.min(currentW + 18, 340)));
      }
    }

    return {
      success: true,
      version: CONFIG.VERSION,
      moduleName: payload.moduleName || sheetName,
      sheetName: sheet.getName(),
      spreadsheetUrl: ss.getUrl(),
      rowsWritten: formattedRows.length,
      updatedAtWita: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss') + ' WITA',
      message: 'Berhasil mengisi ' + formattedRows.length + ' baris ke tab "' + sheet.getName() + '" (Code.gs v2.0).'
    };
  } catch (err) {
    return {
      success: false,
      version: CONFIG.VERSION,
      message: 'Gagal menulis Google Sheet: ' + err.toString()
    };
  }
}

function setupSpreadsheet() {
  var ss = getAppSpreadsheet();

  var projSheet = ss.getSheetByName(CONFIG.SHEET_PROJECTS);
  if (!projSheet) {
    projSheet = ss.insertSheet(CONFIG.SHEET_PROJECTS);
  }
  var headers = [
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
    'Terakhir_Notif_Sent',
    'Waktu_Update'
  ];
  if (projSheet.getLastRow() === 0) {
    projSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    projSheet.getRange(1, 1, 1, headers.length)
      .setBackground('#0b3b3c')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    projSheet.setFrozenRows(1);
  }

  var userSheet = ss.getSheetByName(CONFIG.SHEET_USERS);
  if (!userSheet) {
    userSheet = ss.insertSheet(CONFIG.SHEET_USERS);
  }
  var userHeaders = ['ID_User', 'Username', 'Password', 'Nama_Lengkap', 'Email', 'Role', 'Status_Aktif', 'Terakhir_Login'];
  if (userSheet.getLastRow() === 0) {
    userSheet.getRange(1, 1, 1, userHeaders.length).setValues([userHeaders]);
    userSheet.getRange(1, 1, 1, userHeaders.length)
      .setBackground('#0b3b3c')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    userSheet.setFrozenRows(1);

    userSheet.appendRow(['USR-HK-001', 'admin', 'admin', 'Executive Housekeeper (Admin)', CONFIG.ADMIN_EMAIL, 'Admin', 'Aktif', '']);
    userSheet.appendRow(['USR-HK-002', 'supervisor', 'staff', 'Floor Supervisor Housekeeping', 'hk.spv@midtownhotel.co.id', 'Staff', 'Aktif', '']);
  }

  return { success: true, message: 'Database Spreadsheet HK-PRO berhasil diinisialisasi!' };
}

function checkLogin(username, password) {
  try {
    var ss = getAppSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet) return { success: false, message: 'Sheet Users belum ditemukan. Jalankan setupSpreadsheet().' };

    var data = sheet.getDataRange().getValues();
    var cleanUser = String(username).trim().toLowerCase();
    var cleanPass = String(password).trim();

    for (var i = 1; i < data.length; i++) {
      var rowUser = String(data[i][1]).trim().toLowerCase();
      var rowPass = String(data[i][2]).trim();
      var rowEmail = String(data[i][4]).trim().toLowerCase();
      var rowStatus = String(data[i][6]).trim();

      if ((rowUser === cleanUser || (rowEmail && rowEmail === cleanUser)) && rowPass === cleanPass) {
        if (rowStatus.toLowerCase() === 'nonaktif') {
          return { success: false, message: 'Akun dinonaktifkan oleh Admin.' };
        }
        try {
          sheet.getRange(i + 1, 8).setValue(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss'));
        } catch (e) {}

        return {
          success: true,
          user: {
            id: String(data[i][0]),
            username: String(data[i][1]),
            fullName: String(data[i][3] || data[i][1]),
            email: rowEmail,
            role: String(data[i][5] || 'Staff'),
            active: true
          }
        };
      }
    }
    return { success: false, message: 'Username atau Password salah!' };
  } catch (err) {
    return { success: false, message: 'Error Server: ' + err.toString() };
  }
}

function uploadFileToDrive(base64Data, fileName, mimeType, folderId) {
  try {
    var targetFolderId = folderId || CONFIG.DRIVE_FOLDER_ID;
    var folder = null;

    if (targetFolderId && targetFolderId !== 'GANTI_DENGAN_FOLDER_ID_DRIVE_HK_ANDA') {
      try {
        folder = DriveApp.getFolderById(targetFolderId);
      } catch (e) {
        folder = null;
      }
    }

    if (!folder) {
      var folderName = 'HKPRO_DOKUMENTASI_PROJECT';
      var folders = DriveApp.getFoldersByName(folderName);
      folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
    }

    try {
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (eShare) {}

    var cleanBase64 = base64Data.indexOf('base64,') > -1 ? base64Data.split('base64,')[1] : base64Data;
    var decodedBlob = Utilities.newBlob(Utilities.base64Decode(cleanBase64), mimeType || 'image/jpeg', fileName);
    var uploadedFile = folder.createFile(decodedBlob);
    uploadedFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var fileId = uploadedFile.getId();
    return {
      success: true,
      fileId: fileId,
      fileUrl: 'https://drive.google.com/file/d/' + fileId + '/view?usp=sharing',
      fileName: uploadedFile.getName(),
      message: 'Foto dokumentasi HK-PRO berhasil diunggah!'
    };
  } catch (err) {
    return { success: false, message: 'Gagal upload ke Drive: ' + err.toString() };
  }
}

function saveProjectData(formData) {
  try {
    var ss = getAppSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_PROJECTS);
    if (!sheet) setupSpreadsheet();
    sheet = ss.getSheetByName(CONFIG.SHEET_PROJECTS);

    var data = sheet.getDataRange().getValues();
    var nowTimestamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');

    var dueDate = formData.dueDate ? new Date(formData.dueDate) : new Date();
    var today = new Date();
    dueDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    var sisaHari = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    var targetRowIndex = -1;
    if (formData.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === String(formData.id).trim()) {
          targetRowIndex = i + 1;
          break;
        }
      }
    }

    var rowValues = [
      formData.id || ('HKP-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss')),
      formData.projectName || '',
      formData.areaCode || '',
      formData.category || 'Deep Cleaning Kamar',
      formData.teamOrVendor || '',
      formData.startDate || '',
      formData.dueDate || '',
      sisaHari,
      formData.priority || 'Sedang',
      formData.progressPercent || 0,
      formData.picName || '',
      formData.picEmail || '',
      formData.fileUrl || '',
      formData.status || 'Belum Dikerjakan',
      formData.notes || '',
      formData.lastNotifSent || '-',
      nowTimestamp
    ];

    if (targetRowIndex > 0) {
      if (!formData.lastNotifSent && data[targetRowIndex - 1][15]) {
        rowValues[15] = data[targetRowIndex - 1][15];
      }
      sheet.getRange(targetRowIndex, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return { success: true, id: rowValues[0], message: 'Project Housekeeping berhasil disimpan!' };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan: ' + err.toString() };
  }
}

function batchSaveProjects(projectList) {
  try {
    if (!projectList || !Array.isArray(projectList) || projectList.length === 0) {
      return { success: false, message: 'Daftar project kosong' };
    }
    for (var k = 0; k < projectList.length; k++) {
      saveProjectData(projectList[k]);
    }
    return { success: true, count: projectList.length, message: 'Berhasil menyimpan ' + projectList.length + ' project HK!' };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function getProjects() {
  try {
    var ss = getAppSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_PROJECTS);
    if (!sheet) return { success: true, data: [] };

    var values = sheet.getDataRange().getValues();
    if (values.length <= 1) return { success: true, data: [] };

    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var results = [];

    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      if (!row[0]) continue;

      var dueStr = row[6];
      var sisa = 0;
      if (dueStr) {
        var dueD = new Date(dueStr);
        dueD.setHours(0, 0, 0, 0);
        sisa = Math.ceil((dueD.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      }

      results.push({
        id: String(row[0]),
        projectName: String(row[1] || ''),
        areaCode: String(row[2] || ''),
        category: String(row[3] || 'Deep Cleaning Kamar'),
        teamOrVendor: String(row[4] || ''),
        startDate: row[5] ? Utilities.formatDate(new Date(row[5]), 'Asia/Jakarta', 'yyyy-MM-dd') : '',
        dueDate: row[6] ? Utilities.formatDate(new Date(row[6]), 'Asia/Jakarta', 'yyyy-MM-dd') : '',
        remainingDays: sisa,
        priority: String(row[8] || 'Sedang'),
        progressPercent: Number(row[9] || 0),
        picName: String(row[10] || ''),
        picEmail: String(row[11] || ''),
        fileUrl: String(row[12] || ''),
        status: String(row[13] || 'Belum Dikerjakan'),
        notes: String(row[14] || ''),
        lastNotifSent: String(row[15] || '-'),
        updatedAt: String(row[16] || '')
      });
    }

    return { success: true, data: results };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function deleteProject(projectId) {
  try {
    var ss = getAppSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_PROJECTS);
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(projectId).trim()) {
        sheet.deleteRow(i + 1);
        return { success: true, message: 'Project berhasil dihapus!' };
      }
    }
    return { success: false, message: 'Project tidak ditemukan.' };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function getUsers() {
  try {
    var ss = getAppSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet) return { success: true, data: [] };

    var values = sheet.getDataRange().getValues();
    var list = [];
    for (var i = 1; i < values.length; i++) {
      if (!values[i][0]) continue;
      list.push({
        id: String(values[i][0]),
        username: String(values[i][1]),
        fullName: String(values[i][3]),
        email: String(values[i][4]),
        role: String(values[i][5]),
        active: String(values[i][6]).toLowerCase() === 'aktif',
        lastLogin: String(values[i][7] || '-')
      });
    }
    return { success: true, data: list };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function saveUser(userData) {
  try {
    var ss = getAppSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    var data = sheet.getDataRange().getValues();
    var cleanUsername = String(userData.username).trim().toLowerCase();
    var targetRow = -1;

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][1]).trim().toLowerCase() === cleanUsername) {
        targetRow = i + 1;
        break;
      }
    }

    if (targetRow > 0) {
      sheet.getRange(targetRow, 4).setValue(userData.fullName);
      sheet.getRange(targetRow, 5).setValue(userData.email);
      sheet.getRange(targetRow, 6).setValue(userData.role);
      sheet.getRange(targetRow, 7).setValue(userData.active ? 'Aktif' : 'Nonaktif');
      if (userData.password && userData.password.trim() !== '') {
        sheet.getRange(targetRow, 3).setValue(userData.password.trim());
      }
    } else {
      sheet.appendRow([
        'USR-HK-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss'),
        cleanUsername,
        userData.password || 'staff',
        userData.fullName,
        userData.email,
        userData.role || 'Staff',
        userData.active !== false ? 'Aktif' : 'Nonaktif',
        ''
      ]);
    }
    return { success: true, message: 'Akun tim berhasil disimpan!' };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function sendProjectReminder() {
  var ss = getAppSpreadsheet();
  var sheet = ss.getSheetByName(CONFIG.SHEET_PROJECTS);
  if (!sheet) return { success: false, message: 'Sheet Data_Project_HK belum ada.' };

  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { success: true, sentCount: 0 };

  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var emailsSentCount = 0;

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var projectName = row[1];
    var areaCode = row[2];
    var dueDateRaw = row[6];
    var progress = row[9];
    var picName = row[10];
    var picEmail = row[11];
    var status = row[13];

    if (!dueDateRaw || status === 'Selesai') continue;

    var dueDate = new Date(dueDateRaw);
    dueDate.setHours(0, 0, 0, 0);
    var sisaHari = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    sheet.getRange(i + 1, 8).setValue(sisaHari);

    if (sisaHari <= CONFIG.REMINDER_DAYS_THRESHOLD) {
      var recipient = picEmail ? String(picEmail).trim() : CONFIG.ADMIN_EMAIL;
      var ccEmails = recipient.toLowerCase() === CONFIG.ADMIN_EMAIL.toLowerCase() ? '' : CONFIG.ADMIN_EMAIL;
      var subject = '[HK-PRO] Pengingat Project: ' + projectName + ' (' + areaCode + ') - ' +
        (sisaHari < 0 ? 'Terlambat ' + Math.abs(sisaHari) + ' Hr' : 'H-' + sisaHari);

      var htmlBody = '<div style="font-family:sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">' +
        '<div style="background:#0b3b3c;color:#fff;padding:18px;text-align:center"><h2 style="margin:0">HK-PRO Pengingat Project</h2></div>' +
        '<div style="padding:20px;color:#334155">' +
        '<p>Yth. <strong>' + (picName || 'Supervisor HK') + '</strong>,</p>' +
        '<p>Project <strong>' + projectName + '</strong> di area <strong>' + areaCode + '</strong> memiliki progress <strong>' + progress + '%</strong> dan status <strong>' + status + '</strong>.</p>' +
        '<p>Target selesai: <strong>' + Utilities.formatDate(dueDate, 'Asia/Jakarta', 'dd MMMM yyyy') + '</strong> (' + sisaHari + ' hari lagi).</p>' +
        '</div></div>';

      try {
        GmailApp.sendEmail(recipient, subject, '', { htmlBody: htmlBody, cc: ccEmails, name: 'HK-PRO Housekeeping' });
        sheet.getRange(i + 1, 16).setValue(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'));
        emailsSentCount++;
      } catch (e) {}
    }
  }
  return { success: true, sentCount: emailsSentCount };
}

function createDailyTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'sendProjectReminder') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('sendProjectReminder')
    .timeBased()
    .atHour(7)
    .everyDays(1)
    .inTimezone('Asia/Jakarta')
    .create();
  return 'Trigger harian HK-PRO pukul 07:00 WIB berhasil dipasang!';
}
`;

export const INDEX_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HK-PRO - Housekeeping Project & Preventive Maintenance Hub</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-800 min-h-screen p-6">
  <div class="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
    <div class="flex items-center justify-between border-b border-slate-100 pb-4">
      <div>
        <h1 class="text-xl font-black text-[#0b3b3c]">HK-PRO Google Apps Script Portal</h1>
        <p class="text-xs text-slate-500">Backend & Database Sheet: Data_Project_HK</p>
      </div>
      <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">API Online</span>
    </div>
    <p class="text-sm text-slate-600">
      Salin URL Web App (/exec) dari deployment Apps Script ini ke menu Pengaturan di aplikasi HK-PRO Anda untuk menyinkronkan data Project Housekeeping &amp; Foto Drive secara real-time.
    </p>
  </div>
</body>
</html>
`;

export const SETUP_GUIDE_MARKDOWN = `Panduan Setup HK-PRO (Terisolasi dari Perizinan):
1. Buat Google Spreadsheet BARU bernama DB_HK_PRO.
2. Buat Folder Google Drive BARU bernama HKPRO_DOKUMENTASI_PROJECT.
3. Buka Ekstensi > Apps Script, tempel Code.gs, lalu jalankan setupSpreadsheet().
4. Deploy Web App dengan akses Anyone, lalu tempel URL /exec ke menu Pengaturan HK-PRO.`;
