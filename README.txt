SISTEM INFORMASI KEPEGAWAIAN APOTEK
===================================

ISI FOLDER
- index.html       halaman login dan beranda
- style.css        tampilan
- config.js        URL dan anon/public key Supabase
- app.js           proses login, absensi, upload dan daftar tugas
- supabase.sql     tabel, RLS, dan policy Storage

PENTING
1. Aplikasi ini adalah contoh sederhana untuk tugas/prototipe.
2. Jangan pernah memasukkan service_role key atau secret key ke config.js.
3. Aktifkan RLS dan jalankan SQL sesuai panduan.
4. Buat akun pegawai melalui Supabase Authentication > Users > Add user.
5. Jangan mengaktifkan pendaftaran publik jika hanya admin yang boleh membuat akun.
6. Absensi browser ini hanya mencatat waktu server ketika tombol ditekan. Belum ada GPS,
   foto, validasi lokasi, jadwal shift, persetujuan atasan, atau fitur koreksi.
7. Untuk penggunaan apotek sungguhan, tambahkan role admin, audit log, backup,
   kebijakan privasi, dan uji keamanan sebelum dipakai operasional.
