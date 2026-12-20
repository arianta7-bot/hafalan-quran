// Penerima laporan murajaah untuk Google Sheet.
// Tempel kode ini di Extensions > Apps Script pada Google Sheet laporan,
// lalu Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).

var KOLOM = ['Waktu', 'Nama', 'Surah', 'Ayat', 'Jumlah ayat', 'Lancar sendiri', 'Dibantu',
  'Dinilai sendiri', 'Belum', 'Persen lancar', 'Status', 'Kuis benar', 'Durasi (menit)', 'Rincian'];

function aman(v) {
  // Cegah isian yang dibaca Sheet sebagai rumus.
  var s = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) { sh.appendRow(KOLOM); sh.setFrozenRows(1); }
  sh.appendRow([new Date(), aman(d.nama), aman(d.surah), aman(d.ayat), Number(d.jumlah) || 0,
    Number(d.lancar) || 0, Number(d.dibantu) || 0, Number(d.mandiri) || 0, Number(d.belum) || 0,
    (Number(d.persen) || 0) / 100, aman(d.status), Number(d.kuis) || 0, Number(d.menit) || 0, aman(d.rincian)]);
  sh.getRange(sh.getLastRow(), 10).setNumberFormat('0%');
  return ContentService.createTextOutput('ok');
}
