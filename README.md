# Monopoli Bank

Bank digital berbasis web untuk permainan Monopoli. Pemain bergabung dengan kode sesi dan nama panggilan; bankir mengelola transaksi serta aset. Aplikasi MVP memakai Next.js, Supabase, dan Vercel.

## Menjalankan lokal

1. Buat proyek Supabase.
2. Aktifkan **Anonymous sign-ins** pada pengaturan Authentication Supabase. Pengguna tidak perlu mengisi akun; autentikasi anonim dipakai aplikasi untuk membatasi akses per perangkat/peran.
3. Jalankan migrasi secara berurutan melalui Supabase SQL Editor: `202612040001_initial_schema.sql`, `202612040002_bank_transaction_directions.sql`, lalu `202612040003_admin_room_management.sql`. Jika migrasi sebelumnya sudah pernah dijalankan, jalankan hanya migrasi yang belum diterapkan.
4. Buat satu akun admin privat dari Supabase Dashboard → Authentication → Users. Ambil UUID user tersebut dan daftarkan sebagai admin melalui SQL Editor:

   ```sql
   insert into public.admin_users (user_id)
   values ('UUID_USER_ADMIN');
   ```

   Ganti `UUID_USER_ADMIN` dengan UUID pengguna admin. Jangan aktifkan pendaftaran admin publik. Halaman pengelolaan tersedia di `/admin`.
5. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari pengaturan API proyek Supabase.
6. Jalankan:

   ```sh
   npm install
   npm run dev
   ```

7. Buka `http://localhost:3000`.

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau `CRON_SECRET` pada variabel `NEXT_PUBLIC_*`, mengirimkannya ke browser, atau melakukan commit file `.env.local`.

## Deployment Vercel

- Hubungkan repositori ke Vercel dan tambahkan `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY` sebagai environment variables.
- Tambahkan `NEXT_PUBLIC_SITE_URL` dengan origin domain produksi (contoh: `https://monopoli.example.com`) agar canonical, sitemap, dan metadata berbagi mengarah ke domain utama. Tanpa ini, gunakan `VERCEL_PROJECT_PRODUCTION_URL` sebagai fallback.
- Tambahkan `SUPABASE_SERVICE_ROLE_KEY` dan `CRON_SECRET` sebagai **server-only environment variables**. Keduanya dipakai endpoint terjadwal untuk menghapus ruangan berakhir setelah 30 hari dan ruangan terbengkalai setelah 30 hari tanpa aktivitas.
- `vercel.json` menjadwalkan `/api/cleanup` setiap hari. Pastikan fitur Cron tersedia pada paket Vercel yang digunakan.
- Paket gratis Supabase/Vercel mempunyai batas dan ketentuan yang dapat berubah; periksa sebelum publikasi.

## Fitur awal

- Buat sesi dan pilih apakah bankir ikut bermain; saldo awal default Rp150.000 dan dapat diubah.
- Gabung memakai kode sesi dan nama panggilan (maksimum enam pemain).
- Ajukan pembayaran pemain-ke-pemain, pemain-ke-bank, atau bank-ke-pemain; bankir menyetujui atau menolak.
- Admin privat dapat melihat semua ruangan, mengakhiri sesi, atau menghapus ruangan beserta datanya dari `/admin`.
- Bankir mencatat perubahan saldo, aset, perubahan pemilik/nilai/status aset, dan kebangkrutan secara manual.
- Ringkasan pemenang berdasarkan pemain terakhir yang belum bangkrut atau total uang tunai plus nilai aset tercatat; nilai seri ditampilkan sebagai seri.
- Sinkronisasi antarp perangkat melalui Supabase Realtime.

## Catatan MVP

- Alur lelang, gadai, dan validasi aturan aset belum otomatis; bankir melakukan pencatatan manual.
- Pengguna anonim bergantung pada sesi browser perangkat. Membersihkan penyimpanan browser dapat menghilangkan akses ke sesi tersebut.
- Ruangan berakhir dihapus 30 hari setelah diakhiri; ruangan waiting/active yang tidak memiliki aktivitas selama 30 hari juga dihapus melalui endpoint cron.
- Pengelolaan global memerlukan akun admin yang terdaftar di tabel `admin_users`. Data penghapusan manual/otomatis disimpan di `admin_audit_log`.
- Pastikan secret dan jadwal Vercel sudah dikonfigurasi agar penghapusan otomatis berjalan.
