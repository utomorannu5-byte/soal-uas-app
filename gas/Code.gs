/**
 * APLIKASI KUIS UAS — SLB RUMAH MELATI
 * Google Apps Script Backend
 * 
 * Cara Deploy:
 * 1. Buka https://script.google.com
 * 2. Buat project baru
 * 3. Salin kode ini ke Code.gs
 * 4. Klik Deploy > New deployment
 * 5. Pilih jenis: Web app
 * 6. Eksekusi sebagai: Me
 * 7. Akses untuk: Anyone (atau Only domain sekolah)
 * 8. Klik Deploy, salin URL Web App
 * 9. Paste URL yang sama ke variabel GAS_URL di js/app.js dan js/kuis.js
 */

const SHEET_NAME = 'RiwayatKuis';
const HEADER = [
  'No',
  'Nama Siswa',
  'Kelas',
  'Mata Pelajaran',
  'Mode',
  'Benar',
  'Total',
  'Skor',
  'Tanggal'
];

/**
 * Inisialisasi sheet jika belum ada header
 */
function onOpen() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADER);
  } else {
    // Pastikan header ada
    const lastRow = sheet.getLastRow();
    if (lastRow === 0) {
      sheet.appendRow(HEADER);
    }
  }
}

/**
 * Handle request POST dari aplikasi web
 */
function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(HEADER);
    }
    
    // Parse data dari request
    const data = JSON.parse(e.postData.contents);
    
    // Ambil nomor baris berikutnya
    const lastRow = sheet.getLastRow();
    const no = lastRow === 0 ? 1 : lastRow; // header already counted
    
    // Siapkan baris data
    const row = [
      no,
      data.namaSiswa || '-',
      data.kelas || '-',
      data.namaMapel || '-',
      data.mode || '-',
      data.benar || 0,
      data.total || 0,
      data.skor || 0,
      data.tanggal || new Date().toISOString()
    ];
    
    sheet.appendRow(row);
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success', message: 'Data tersimpan' }))
      .setMimeType(ContentService.MIME_TYPE_JSON)
      .setHeaders({
        'Access-Control-Allow-Origin': '*'
      });
      
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MIME_TYPE_JSON)
      .setHeaders({
        'Access-Control-Allow-Origin': '*'
      });
  }
}

/**
 * Handle request GET (untuk mengambil data, opsional)
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(HEADER);
    }
    
    const data = sheet.getDataRange().getValues();
    
    // Konversi ke array of objects
    const header = data[0];
    const rows = data.slice(1);
    const result = rows.map(row => {
      const obj = {};
      header.forEach((h, i) => {
        obj[h] = row[i];
      });
      return obj;
    });
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success', data: result }))
      .setMimeType(ContentService.MIME_TYPE_JSON)
      .setHeaders({
        'Access-Control-Allow-Origin': '*'
      });
      
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MIME_TYPE_JSON)
      .setHeaders({
        'Access-Control-Allow-Origin': '*'
      });
  }
}


