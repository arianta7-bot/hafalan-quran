# Hafalan Juz 29 dan 30

Halaman latihan hafalan Al-Qur'an Juz 29 (Al-Mulk sampai Al-Mursalat) dan Juz 30 (An-Naba' sampai An-Nas):

- **Baca berulang:** audio qari per ayat dengan ulangan dan jeda untuk menirukan, kata bisa disembunyikan bertahap, penghitung ulangan.
- **Susun kata:** kata dalam 1 sampai 3 ayat diacak lalu disusun kembali.
- **Sambung ayat:** qari membaca satu ayat acak, peserta menyambung 1 ayat, 3 ayat atau sampai akhir surah; hasilnya ikut masuk laporan.
- **Setor bacaan:** baca lewat mikrofon (paling baik di Chrome), ayat muncul kata demi kata saat cocok. Hasilnya bisa dikirim sebagai laporan ke Google Sheet orang tua.

Pengecekan bacaan hanya mencocokkan kata, belum menilai tajwid.

## Mengatur laporan

1. Buka Google Sheet laporan, lalu pilih **Extensions > Apps Script**.
2. Hapus isi editor, tempel isi `apps-script/Code.gs`, lalu simpan.
3. Pilih **Deploy > New deployment**, jenis **Web app**, *Execute as* **Me**, *Who has access* **Anyone**, lalu **Deploy** dan izinkan aksesnya.
4. Salin alamat Web app (berakhiran `/exec`) dan isikan ke `config.js`.

## Sumber

- Teks Al-Qur'an rasm Utsmani dan terjemahan Kementerian Agama RI: The Noble Qur'an Encyclopedia (quranenc.com), lewat paket npm `quran-json` 3.1.2. Teks tidak diubah.
- Transliterasi Latin untuk pencocokan: Tanzil.net.
- Audio per ayat: everyayah.com.
