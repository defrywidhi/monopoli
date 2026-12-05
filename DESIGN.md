# Rancangan Awal — Bank Digital Monopoli

Dokumen ini menerjemahkan `REQUIREMENTS.md` menjadi rancangan alur dan data untuk MVP. Ini rancangan awal, bukan keputusan implementasi final. Prioritasnya alur sederhana, riwayat yang dapat dipercaya, dan biaya operasional rendah.

## 1. Prinsip desain

- Pemain dapat memahami saldo dan status transaksi dengan cepat saat permainan berlangsung.
- Bankir menjadi satu-satunya pihak yang dapat menyetujui transaksi dan mengubah saldo.
- Semua perubahan saldo dicatat sebagai peristiwa baru; riwayat tidak diedit atau dihapus dari antarmuka normal.
- Sesi dapat digunakan tanpa akun, tetapi akses bankir harus memiliki rahasia/token terpisah dari kode bergabung pemain.
- Gunakan layanan gratis selama cukup, tetapi jangan mengandalkan paket gratis sebagai jaminan tanpa batas.

## 2. Alur layar

### 2.1 Beranda

- **Buat sesi** — untuk bankir.
- **Gabung sesi** — untuk pemain, dengan kode sesi dan nama panggilan.

### 2.2 Buat sesi (bankir)

1. Masukkan nama panggilan bankir.
2. Pilih: bankir ikut bermain atau hanya mengelola bank.
3. Tampilkan saldo awal default Rp150.000; bankir dapat mengubahnya.
4. Atur sesi untuk 2–6 pemain.
5. Buat sesi.
6. Tampilkan kode sesi dan tautan/QR untuk dibagikan.
7. Simpan akses bankir pada perangkat pembuat; sediakan cara bergabung kembali pada perangkat yang sama selama masa sesi.

### 2.3 Gabung sesi (pemain)

1. Masukkan kode sesi.
2. Masukkan nama panggilan yang belum digunakan di sesi tersebut.
3. Tampilkan konfirmasi nama dan saldo awal yang ditentukan bankir.
4. Setelah bergabung, buka tampilan pemain.

### 2.4 Tampilan pemain

- Nama panggilan dan saldo terkini ditampilkan paling menonjol.
- Tombol **Ajukan transaksi**.
- Daftar transaksi terbaru dengan status: menunggu, disetujui, atau ditolak.
- Form transaksi: kategori, jumlah, penerima jika relevan, aset terkait jika relevan, dan catatan opsional.
- Tampilan aset yang dimiliki pemain, termasuk properti/tanah, rumah, hotel, dan aset lain yang dicatat dalam sesi. Pencatatan dilakukan manual; aplikasi tidak memvalidasi aturan pembelian atau pembangunan pada MVP.
- Pemain tidak dapat mengubah saldo sendiri.

### 2.5 Panel bankir

- Kode sesi dan daftar pemain beserta saldo.
- Bagian **Menunggu persetujuan** dengan rincian pemohon, tujuan, jumlah, dan catatan.
- Aksi **Setujui** dan **Tolak**; penolakan dapat menyertakan alasan.
- Aksi **Catat transaksi** untuk transaksi manual (misalnya pajak, hadiah, atau pembayaran lain).
- Pengelolaan aset secara manual dan sambil bermain: saat aset diperoleh atau dibangun, masukkan nama, kategori, pemilik, dan nilai/harga yang disepakati. Tidak perlu mengisi katalog aset sebelum permainan.
- Rumah dan hotel dicatat sebagai aset yang terkait dengan properti, dengan biaya yang dimasukkan saat dibangun.
- Perubahan pemilik/nilai dicatat sebagai peristiwa riwayat. Katalog aset bawaan dapat menjadi pengembangan berikutnya.
- Pencatatan hasil lelang secara manual: aset, pemenang, dan harga. Lelang interaktif di ponsel berada di luar MVP.
- Aksi **Koreksi saldo** yang wajib meminta alasan.
- Aksi **Akhiri sesi** dengan konfirmasi dan ringkasan saldo/aset serta pemenang.
- Riwayat seluruh sesi.

### 2.6 Akhiri sesi

Sediakan aksi untuk mengakhiri sesi setelah konfirmasi bankir. Tampilkan ringkasan saldo, aset, dan pemenang. Jika sesi berakhir karena kebangkrutan, pemenangnya adalah pemain terakhir yang masih aktif. Jika sesi berakhir sebelum ada yang bangkrut, pemenangnya adalah pemain dengan total kekayaan tertinggi: saldo tunai ditambah nilai aset yang tercatat. Nilai aset memakai nilai/harga yang dimasukkan saat aset diperoleh atau dibangun. Jika nilai tertinggi seri, tampilkan hasil seri. Ekspor tidak termasuk MVP. Sesi dan riwayat tersedia untuk dibaca selama 30 hari setelah sesi diakhiri, lalu dihapus otomatis.

## 3. Aturan transaksi dan saldo

- Jumlah transaksi harus positif; arah transaksi ditentukan oleh jenis dan pihak yang terlibat.
- Permintaan pemain dibuat sebagai transaksi berstatus `pending` dan tidak langsung mengubah saldo.
- Ada tiga arah transaksi yang diajukan pemain: `player_to_player` (bayar pemain lain), `player_to_bank` (bayar bank), dan `bank_to_player` (menerima uang dari bank).
- Bank adalah pihak virtual, bukan peserta dengan saldo. Transaksi ke/dari bank hanya mengubah saldo pemain yang terlibat.
- Kategori transaksi mencakup pembayaran/sewa, pajak, denda, kartu Kesempatan, Dana Umum, pembelian aset, dan lainnya.
- Saat pemain melewati Start, bankir dapat menggunakan aksi khusus untuk menambahkan Rp20.000; transaksi dicatat dengan kategori/alasan **Melewati Start**.
- Jika bankir ikut bermain, kontrol saldo bankir sendiri tersedia sama seperti pemain lain, termasuk bonus Start dan koreksi saldo.
- Persetujuan bankir memvalidasi ulang saldo terkini sebelum perubahan diterapkan.
- Jika pemain tidak memiliki uang tunai cukup untuk memenuhi kewajiban, alur permainan yang dimaksud adalah melelang aset pemain untuk menutup kekurangan. Jika hasil pelelangan tetap tidak cukup, pemain dinyatakan bangkrut/kalah.
- Untuk MVP, bankir dapat mencatat pelelangan dan perubahan kepemilikan aset secara manual; sistem harus menjaga agar saldo, aset, dan riwayat konsisten. Otomatisasi proses lelang dan penentuan bangkrut dapat menjadi pengembangan lanjutan.
- Transaksi bankir yang langsung dicatat tetap menghasilkan catatan pelaku dan entri saldo yang dapat ditelusuri.
- Koreksi saldo meminta pemain terdampak, nilai perubahan bertanda positif atau negatif, dan alasan. Koreksi menyimpan saldo sebelum/sesudah serta identitas bankir.
- Transaksi ditolak tidak mengubah saldo dan tetap terlihat di riwayat dengan status serta waktu keputusan.
- Persetujuan harus atomik: perubahan saldo dan catatan transaksi berhasil bersama-sama atau tidak terjadi sama sekali. Ini mencegah saldo berubah tanpa jejak transaksi.

## 4. Model data konseptual

### GameSession

- `id`
- `join_code` (unik dan tidak mudah ditebak)
- `status` (waiting, active, ended)
- `banker_player_id` (kosong jika bankir tidak bermain)
- `created_at`, `ended_at`

### Participant

- `id`
- `session_id`
- `nickname`
- `role` (banker atau player; satu peserta dapat memegang peran bankir dan pemain)
- `balance` (hanya diperbarui melalui operasi saldo yang tervalidasi)
- `status` (active, bankrupt/eliminated)
- `joined_at`

### Asset

- `id`, `session_id`
- `name`, `category` (tanah/properti, rumah, hotel, atau kategori lain)
- `owner_participant_id` (kosong jika dimiliki bank/belum dimiliki)
- `value` (nilai/harga yang dicatat saat diperoleh atau dibangun; digunakan untuk ringkasan kekayaan)
- `parent_asset_id` (opsional, misalnya rumah/hotel terkait properti)
- `status` (opsional dan dicatat manual, misalnya aktif, digadaikan, atau dilelang)
- `created_at`

Aset ditambahkan sambil bermain saat diperoleh atau dibangun; tidak perlu mengisi katalog sebelum sesi. Bankir memasukkan nama, kategori (kategori umum atau kategori khusus), pemilik, dan nilai/harga. Rumah/hotel ditautkan ke properti terkait. Status aset bersifat opsional dan dicatat manual, misalnya aktif, digadaikan, atau dilelang. Perubahan kepemilikan, nilai, atau status aset juga dicatat sebagai peristiwa/entri riwayat, bukan hanya menimpa data tanpa jejak. Pada MVP, pencatatan aset dilakukan manual dan tidak memvalidasi aturan pembelian, pembangunan, atau gadai. Katalog aset bawaan dapat ditambahkan kemudian.

### Transaction

- `id`, `session_id`
- `type` (payment, bank, manual, asset_purchase, auction, adjustment, atau tipe lain)
- `status` (pending, approved, rejected)
- `from_participant_id` (opsional untuk transaksi bank)
- `to_participant_id` (opsional untuk transaksi bank)
- `amount` (nilai positif; arah ditentukan oleh pihak/tipe)
- `description` atau `reason`
- `created_by`, `decided_by`
- `created_at`, `decided_at`
- Nilai saldo sebelum/sesudah untuk setiap peserta yang berubah, atau entri ledger terpisah yang menyimpan perubahan per peserta.

Untuk implementasi, model **ledger/entri perubahan saldo yang append-only** lebih mudah diaudit daripada hanya menyimpan saldo akhir. Saldo yang ditampilkan dapat dihitung dari ledger atau disimpan sebagai nilai ringkasan yang diperbarui dalam transaksi database yang sama.

## 5. Akses dan keamanan minimum

Tidak ada pendaftaran akun dengan nama pengguna/kata sandi, tetapi aplikasi memakai identitas Supabase Anonymous Sign-In per browser/perangkat agar backend dapat membedakan peserta dan bankir.

- Kode sesi hanya untuk bergabung, bukan kunci bankir. Peran bankir dan pemain dikaitkan dengan identitas anonim Supabase.
- RLS membatasi pembacaan data ke anggota sesi; operasi saldo dan aset menggunakan fungsi database yang memvalidasi peran dan sesi.
- Kunci `service_role` hanya digunakan server-side untuk pekerjaan terjadwal dan tidak boleh dikirim ke browser.
- Membersihkan penyimpanan browser dapat menghilangkan akses ke sesi. Pemulihan/perpindahan bankir ke perangkat lain belum termasuk MVP.
- Kode sesi perlu dibagikan hanya kepada pemain yang dimaksud. Penambahan rate limit khusus untuk percobaan kode dapat dievaluasi sebelum publikasi.

## 6. Stack teknis yang disepakati

- **Frontend:** Next.js dengan React dan TypeScript.
- **Backend/database:** Supabase PostgreSQL.
- **Sinkronisasi langsung:** Supabase Realtime.
- **Hosting:** Vercel.
- **Pembersihan sesi:** Vercel Cron memanggil endpoint server-side harian; endpoint menghapus sesi yang melewati masa retensi 30 hari menggunakan kunci service role.
- **Antarmuka:** web responsif untuk ponsel dan desktop; dukungan PWA dapat ditambahkan bila dibutuhkan.

Paket gratis Supabase dan Vercel menjadi prioritas untuk MVP. Batas penggunaan, kebijakan proyek tidak aktif, kapasitas database/realtime, dan dukungan penjadwalan penghapusan sesi harus diperiksa saat implementasi dan sebelum publikasi. Paket gratis tidak menjamin penggunaan tanpa batas atau tanpa perubahan ketentuan.

Keputusan prinsip:

- Semua perubahan saldo dilakukan melalui operasi server-side/database yang atomik.
- Realtime digunakan untuk memperbarui saldo, daftar permintaan, dan riwayat di perangkat lain.
- Perhitungan saldo dan pemeriksaan izin tidak boleh hanya dilakukan di browser.
- Siapkan validasi biaya dan batas layanan sebelum aplikasi dipublikasikan.
- Tidak ada pengumpulan data pribadi yang tidak diperlukan; nama panggilan dan data sesi saja untuk MVP.

## 7. Kriteria uji alur

1. Bankir membuat sesi pada satu perangkat dan pemain bergabung dari perangkat lain.
2. Dua pemain dengan nama sama tidak dapat bergabung dalam satu sesi.
3. Pemain mengajukan pembayaran ke pemain lain, pembayaran ke bank, atau penerimaan uang dari bank; saldo tidak berubah sampai bankir menyetujui.
4. Saat disetujui, saldo pihak terkait berubah sesuai arah transaksi dan riwayat menampilkan sumber/tujuan yang benar.
5. Bankir mencatat bonus Rp20.000 saat pemain melewati Start; saldo pemain dan riwayat diperbarui.
5. Permintaan yang ditolak tetap tercatat, tanpa perubahan saldo.
6. Bankir mencatat transaksi manual dan kedua saldo/riwayat diperbarui.
7. Bankir mengoreksi saldo dengan alasan; saldo berubah dan koreksi terlihat sebagai catatan terpisah.
8. Bankir dapat mencatat aset saat diperoleh/dibangun dan hasil lelang manual; pemilik, nilai, serta riwayat aset diperbarui.
9. Bankir dapat mengakhiri sesi dan melihat ringkasan serta pemenang: pemain terakhir yang belum bangkrut, atau pemain dengan total kekayaan tertinggi (saldo tunai ditambah nilai aset tercatat) jika sesi berakhir sebelum ada yang bangkrut; nilai seri ditampilkan sebagai seri.
10. Pemain tidak dapat menyetujui transaksi atau melakukan koreksi dengan token akses pemain.
11. Jika dua permintaan berkompetisi atas saldo yang sama, sistem tidak mengizinkan saldo menjadi tidak valid akibat kondisi balapan.
12. Perubahan terlihat pada perangkat lain selama koneksi internet tersedia.

## 8. Keputusan yang sudah disepakati

- Stack MVP: Next.js/React/TypeScript, Supabase PostgreSQL dan Realtime, serta Vercel.
- Saldo awal default Rp150.000 dan dapat diubah bankir.
- Transaksi pemain mendukung arah pemain→pemain, pemain→bank, dan bank→pemain; bank merupakan pihak virtual tanpa saldo terpisah.
- Sesi dan riwayat bisa dibaca selama 30 hari setelah diakhiri, lalu dihapus otomatis.
- Aset dicatat sambil bermain saat diperoleh atau dibangun; katalog harga di awal tidak wajib. Bankir mencatat nama, kategori, pemilik, dan nilai/harga, tanpa validasi aturan aset pada MVP.
- Nilai total kekayaan memakai saldo tunai ditambah nilai aset yang tercatat. Jika nilai tertinggi seri, hasil ditampilkan sebagai seri.
- Jika uang tunai tidak cukup, aset dapat dilelang; bankir mencatat aset, pemenang lelang, dan harga secara manual. Jika hasil pelelangan tetap tidak cukup, pemain bangkrut/kalah. Lelang interaktif melalui ponsel dapat dikembangkan kemudian.
- Bankir dapat mengakhiri sesi dan melihat ringkasan serta pemenang: pemain terakhir yang belum bangkrut, atau total kekayaan tertinggi (saldo tunai ditambah nilai aset) jika sesi berakhir sebelum ada yang bangkrut. Ekspor tidak termasuk MVP.
- Pemulihan akses bankir dari perangkat lain tidak wajib untuk MVP.
- Sesi mendukung 2–6 pemain. Rancangan sementara menghitung bankir yang ikut bermain sebagai pemain.
- PIN bankir tambahan tidak wajib untuk tahap awal.

## 9. Keputusan yang masih perlu dibuat

1. Detail daftar kategori aset bawaan (kategori khusus tetap dapat dimasukkan).
2. Aturan gadai dan alur lelang otomatis, jika fitur tersebut dikembangkan setelah MVP.
