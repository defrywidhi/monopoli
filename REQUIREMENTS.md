# Acuan Kebutuhan — Bank Digital Monopoli

## 1. Ringkasan

Aplikasi web untuk membantu keluarga atau pasangan mengelola uang saat bermain Monopoli. Tujuan utamanya menggantikan uang kertas dan memudahkan pemain melihat saldo, sementara bankir mengelola serta menyetujui transaksi. Aplikasi versi awal memerlukan koneksi internet dan harus diupayakan gratis untuk skala penggunaan kecil.

Dokumen ini merangkum kesepakatan awal dan menjadi acuan sebelum desain alur, teknis, dan implementasi. Hal yang belum diputuskan dicatat pada bagian **Asumsi dan pertanyaan terbuka**.

## 2. Target pengguna

- Keluarga, pasangan, atau kelompok kecil yang bermain bersama.
- Pemain menggunakan ponsel masing-masing untuk melihat saldo dan mengajukan transaksi.
- Satu orang bertindak sebagai bankir melalui satu perangkat.
- Bankir boleh ikut bermain sebagai pemain, atau hanya mengelola bank.

## 3. Tujuan produk

1. Mengurangi kebutuhan membagikan dan menghitung uang kertas.
2. Menampilkan saldo pemain dengan mudah dari ponsel masing-masing.
3. Menjadikan transaksi dan koreksi saldo transparan melalui riwayat.
4. Menjaga pengalaman penggunaan tetap sederhana dan biaya operasional serendah mungkin.

## 4. Ruang lingkup versi awal (MVP)

### 4.1 Sesi permainan

- Bankir dapat membuat sesi permainan.
- Sesi memiliki kode untuk dibagikan kepada pemain.
- Pemain bergabung menggunakan nama panggilan; pembuatan akun tidak diperlukan.
- Nama panggilan harus unik di dalam satu sesi.
- Satu sesi memiliki tepat satu bankir.
- Sesi mendukung 2–6 pemain. Untuk rancangan awal, batas ini dihitung sebagai pemain; bankir yang tidak ikut bermain tidak dihitung.
- Sesi memerlukan koneksi internet agar data tersinkron antarperangkat.

### 4.2 Peran bankir

Saat membuat sesi, pembuat memilih salah satu mode:

1. **Bankir ikut bermain:** bankir mengelola sesi dan juga memiliki saldo sebagai pemain. Satu perangkat dapat digunakan untuk kedua fungsi tersebut.
2. **Bankir tidak ikut bermain:** bankir hanya mengelola sesi dan tidak memiliki saldo pemain.

Bankir dapat mengelola pemain dan menyetujui atau menolak transaksi yang diajukan.

### 4.3 Saldo dan transaksi

- Saldo awal default adalah Rp150.000; bankir dapat mengubahnya saat menyiapkan sesi.
- Saat pemain melewati Start, bankir dapat mencatat bonus Rp20.000 melalui aksi khusus; catatan masuk ke riwayat sebagai transaksi bank.
- Jika bankir ikut bermain, ia juga merupakan pemain biasa dan dapat menerima bonus Start serta mengelola/koreksi saldonya sendiri.
- Pemain dapat melihat saldo terkini.
- Pemain dapat mengajukan tiga arah transaksi: membayar pemain lain, membayar bank, atau menerima uang dari bank.
- Kategori transaksi mencakup pembayaran/sewa, pajak, denda, kartu Kesempatan, Dana Umum, pembelian aset, dan lainnya.
- Semua transaksi yang diajukan pemain baru mengubah saldo setelah disetujui bankir. Bankir juga dapat mencatat transaksi langsung.
- Bank adalah pihak virtual tanpa saldo akun tersendiri; pada transaksi bank, hanya saldo pemain terkait yang berubah.
- Sistem menyediakan pencatatan sederhana untuk aset dalam permainan, termasuk tanah/properti, rumah, hotel, dan aset lain yang relevan. Aset dicatat saat diperoleh atau dibangun; tidak perlu mengisi katalog seluruh aset sebelum permainan.
- Saat mencatat aset, bankir memasukkan nama, kategori, pemilik, dan nilai/harga yang disepakati. Rumah dan hotel dicatat sebagai aset terkait properti dengan biaya yang dimasukkan saat dibangun.
- Pencatatan dilakukan manual; sistem tidak memvalidasi aturan pembelian atau pembangunan pada MVP. Katalog aset bawaan dapat dipertimbangkan kemudian.
- Perubahan kepemilikan aset dan harga/nilai yang dicatat harus dapat ditelusuri melalui riwayat.
- Bankir dapat mencatat transaksi langsung untuk kejadian permainan seperti pajak, hadiah, kartu, penjara, lelang, pinjaman, atau pembayaran lainnya.
- Lelang dicatat bankir secara manual, termasuk pemenang dan harga. Lelang interaktif melalui ponsel tidak termasuk MVP.
- Riwayat menampilkan transaksi dan statusnya agar pemain dapat meninjau apa yang terjadi.

### 4.4 Koreksi saldo dan audit

- Bankir boleh mengoreksi saldo bila terjadi kesalahan.
- Koreksi harus menjadi catatan baru; riwayat sebelumnya tidak boleh dihapus atau diam-diam diubah.
- Catatan koreksi setidaknya memuat pemain yang terdampak, jumlah perubahan, saldo sebelum dan sesudah, waktu, bankir yang melakukan koreksi, serta alasan.
- Transaksi yang perlu diperbaiki sebaiknya dikoreksi dengan catatan transaksi lanjutan, bukan dihapus dari riwayat.

### 4.5 Akhir sesi

- Bankir dapat mengakhiri sesi.
- Saat mengakhiri sesi, sistem menampilkan ringkasan hasil dan pemenang. Jika sesi berakhir karena kebangkrutan, pemenangnya adalah pemain terakhir yang belum bangkrut. Jika sesi berakhir sebelum ada pemain bangkrut, pemenang ditentukan dari total kekayaan (saldo tunai ditambah nilai aset yang tercatat). Jika nilai tertinggi seri, hasil ditampilkan sebagai seri.
- Ekspor data tidak termasuk MVP.
- Sesi dan riwayat dapat dibaca selama 30 hari setelah diakhiri, lalu dihapus otomatis.

### 4.6 Antarmuka

- Berupa web app yang nyaman digunakan di ponsel.
- Antarmuka pemain berfokus pada saldo, pengajuan transaksi, dan riwayat.
- Antarmuka bankir berfokus pada permintaan yang menunggu persetujuan, pengelolaan saldo, pemain, dan riwayat.
- Pembuatan aplikasi native untuk Android/iOS tidak termasuk kebutuhan MVP.

## 5. Alur utama yang diharapkan

1. Bankir membuka aplikasi dan membuat sesi.
2. Bankir memilih apakah ia ikut bermain, lalu membagikan kode sesi.
3. Pemain bergabung dengan kode tersebut dan memasukkan nama panggilan.
4. Bankir menyiapkan pemain serta saldo awal.
5. Selama permainan, pemain melihat saldo dan dapat mengajukan transaksi.
6. Bankir meninjau, menyetujui atau menolak transaksi; transaksi manual dapat dicatat bankir.
7. Semua perubahan saldo dan keputusan tercermin pada riwayat.
8. Jika ada kesalahan, bankir membuat koreksi dengan alasan tanpa menghilangkan jejak transaksi sebelumnya.

## 6. Batasan dan prinsip

- **Internet diperlukan** untuk versi awal. Dukungan offline tidak termasuk MVP.
- **Gratis adalah prioritas utama.** Rancangan sebaiknya menggunakan layanan atau paket gratis yang memadai untuk skala kecil dan menghindari biaya yang tidak diperlukan.
- Paket gratis pihak ketiga dapat memiliki batas penggunaan dan ketentuan yang berubah; biaya Rp0 tidak dapat dijamin tanpa batas atau selamanya.
- Tidak ada akun pengguna pada MVP; kode sesi dan nama panggilan menjadi cara bergabung yang sederhana.
- Sesi berkode bukan mekanisme keamanan setara akun. Kode perlu dibagikan hanya kepada peserta yang dimaksud.
- Aplikasi mendukung pencatatan transaksi secara fleksibel; otomatisasi seluruh variasi aturan permainan bukan syarat awal.

## 7. Di luar cakupan MVP

- Penggunaan tanpa internet dan sinkronisasi setelah koneksi pulih.
- Akun, kata sandi, dan profil permanen.
- Pemulihan atau pemindahan akses bankir ke perangkat lain.
- Ekspor riwayat sesi.
- Otomatisasi penuh lelang, kartu, dan seluruh aturan Monopoli; pencatatan manual oleh bankir tetap tersedia.
- Fitur sosial atau kompetitif di luar sesi permainan.
- Aplikasi native terpisah untuk Android dan iOS.

## 8. Asumsi dan pertanyaan terbuka

Hal-hal berikut belum diputuskan dan perlu dikonfirmasi sebelum atau selama perancangan rinci:

1. Detail daftar kategori aset bawaan dapat ditentukan saat implementasi; kategori khusus tetap dapat dimasukkan. Status aset bersifat opsional dan dicatat manual, misalnya digadaikan.

## 9. Kriteria penerimaan awal

MVP dapat dianggap memenuhi kebutuhan inti apabila:

- Bankir dapat membuat sesi, menentukan apakah ikut bermain, dan mengatur saldo awal (default Rp150.000).
- Pemain dapat bergabung dengan kode dan nama panggilan tanpa membuat akun; sesi membatasi 2–6 pemain.
- Setiap pemain dapat melihat saldonya dari perangkat sendiri.
- Pemain dapat mengajukan transaksi dan saldo baru berubah setelah bankir menyetujuinya.
- Bankir dapat mencatat transaksi manual, transaksi aset, serta melakukan koreksi saldo.
- Aset dan perubahan kepemilikannya dapat dicatat dan dilihat oleh peserta.
- Bankir dapat mengakhiri sesi dan melihat ringkasan hasil serta pemenang: pemain terakhir yang belum bangkrut, atau total kekayaan tertinggi (saldo tunai ditambah nilai aset yang tercatat) jika sesi berakhir sebelum ada yang bangkrut; jika seri, hasil ditampilkan sebagai seri.
- Riwayat menunjukkan transaksi, perubahan aset, serta koreksi dengan informasi yang cukup untuk menjelaskan perubahan saldo dan kepemilikan.
- Sistem bekerja antarperangkat saat terhubung ke internet.
- Penggunaan dapat dimulai tanpa biaya, dengan catatan layanan gratis memiliki batas dan ketentuan masing-masing.
