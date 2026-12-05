# Monopoli Bank

Bank digital berbasis web untuk permainan Monopoli. Pemain bergabung dengan kode sesi dan nama panggilan; bankir mengelola transaksi serta aset. Aplikasi MVP memakai Next.js, Supabase, dan Vercel.

## Menjalankan lokal

1. Buat proyek Supabase.
2. Aktifkan **Anonymous sign-ins** pada pengaturan Authentication Supabase. Pengguna tidak perlu mengisi akun; autentikasi anonim dipakai aplikasi untuk membatasi akses per perangkat/peran.
3. Jalankan isi `supabase/migrations/202612040001_initial_schema.sql` melalui Supabase SQL Editor.
4. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari pengaturan API proyek Supabase.
5. Jalankan:

   ```sh
   npm install
   npm run dev
   ```

6. Buka `http://localhost:3000`.

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau `CRON_SECRET` pada variabel `NEXT_PUBLIC_*`, mengirimkannya ke browser, atau melakukan commit file `.env.local`.

## Deployment Vercel

- Hubungkan repositori ke Vercel dan tambahkan `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY` sebagai environment variables.
- Tambahkan `SUPABASE_SERVICE_ROLE_KEY` dan `CRON_SECRET` sebagai **server-only environment variables**. Keduanya dipakai endpoint terjadwal untuk menghapus sesi yang sudah melewati 30 hari.
- `vercel.json` menjadwalkan `/api/cleanup` setiap hari. Pastikan fitur Cron tersedia pada paket Vercel yang digunakan.
- Paket gratis Supabase/Vercel mempunyai batas dan ketentuan yang dapat berubah; periksa sebelum publikasi.

## Fitur awal

- Buat sesi dan pilih apakah bankir ikut bermain; saldo awal default Rp150.000 dan dapat diubah.
- Gabung memakai kode sesi dan nama panggilan (maksimum enam pemain).
- Ajukan pembayaran, lalu bankir menyetujui atau menolak.
- Bankir mencatat perubahan saldo, aset, perubahan pemilik/nilai/status aset, dan kebangkrutan secara manual.
- Ringkasan pemenang berdasarkan pemain terakhir yang belum bangkrut atau total uang tunai plus nilai aset tercatat; nilai seri ditampilkan sebagai seri.
- Sinkronisasi antarp perangkat melalui Supabase Realtime.

## Catatan MVP

- Alur lelang, gadai, dan validasi aturan aset belum otomatis; bankir melakukan pencatatan manual.
- Pengguna anonim bergantung pada sesi browser perangkat. Membersihkan penyimpanan browser dapat menghilangkan akses ke sesi tersebut.
- Data sesi dihapus setelah 30 hari melalui endpoint cron. Pastikan secret dan jadwal Vercel sudah dikonfigurasi agar penghapusan berjalan.
