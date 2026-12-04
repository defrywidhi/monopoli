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
- Sesi memerlukan koneksi internet agar data tersinkron antarperangkat.

### 4.2 Peran bankir

Saat membuat sesi, pembuat memilih salah satu mode:

1. **Bankir ikut bermain:** bankir mengelola sesi dan juga memiliki saldo sebagai pemain. Satu perangkat dapat digunakan untuk kedua fungsi tersebut.
2. **Bankir tidak ikut bermain:** bankir hanya mengelola sesi dan tidak memiliki saldo pemain.

Bankir dapat mengelola pemain dan menyetujui atau menolak transaksi yang diajukan.

### 4.3 Saldo dan transaksi

- Pemain dapat melihat saldo terkini.
- Pemain dapat mengajukan transaksi, misalnya pembayaran kepada pemain lain atau pembayaran kepada bank.
- Saldo hanya berubah setelah transaksi disetujui bankir.
- Bankir dapat mencatat transaksi langsung untuk kejadian permainan seperti pajak, hadiah, kartu, penjara, lelang, pinjaman, atau pembayaran lainnya.
- Jenis aturan di atas pada MVP ditangani sebagai transaksi manual; aplikasi tidak harus mengotomatisasi seluruh aturan Monopoli.
- Riwayat menampilkan transaksi dan statusnya agar pemain dapat meninjau apa yang terjadi.

### 4.4 Koreksi saldo dan audit

- Bankir boleh mengoreksi saldo bila terjadi kesalahan.
- Koreksi harus menjadi catatan baru; riwayat sebelumnya tidak boleh dihapus atau diam-diam diubah.
- Catatan koreksi setidaknya memuat pemain yang terdampak, jumlah perubahan, saldo sebelum dan sesudah, waktu, bankir yang melakukan koreksi, serta alasan.
- Transaksi yang perlu diperbaiki sebaiknya dikoreksi dengan catatan transaksi lanjutan, bukan dihapus dari riwayat.

### 4.5 Antarmuka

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
- Otomatisasi seluruh kartu dan aturan Monopoli.
- Fitur sosial atau kompetitif di luar sesi permainan.
- Aplikasi native terpisah untuk Android dan iOS.

## 8. Asumsi dan pertanyaan terbuka

Hal-hal berikut belum diputuskan dan perlu dikonfirmasi sebelum atau selama perancangan rinci:

1. Berapa saldo awal dan pecahan/nominal yang digunakan? Apakah nilainya dapat diatur saat membuat sesi?
2. Apakah kode sesi cukup, atau bankir juga perlu PIN untuk mencegah orang lain mengambil alih kontrol sesi?
3. Kapan sesi berakhir, dan apakah riwayat sesi perlu bisa dibuka kembali atau diekspor setelah permainan selesai?
4. Apakah jumlah pemain perlu dibatasi, atau cukup mengikuti aturan dan kemampuan layanan yang digunakan?
5. Apakah pemain boleh mengajukan hanya pembayaran, atau juga jenis transaksi lain yang dipilih dari daftar?
6. Apakah persetujuan bankir diperlukan untuk setiap transaksi pemain tanpa pengecualian? Kesepakatan saat ini: ya.

## 9. Kriteria penerimaan awal

MVP dapat dianggap memenuhi kebutuhan inti apabila:

- Bankir dapat membuat sesi dan menentukan apakah ikut bermain.
- Pemain dapat bergabung dengan kode dan nama panggilan tanpa membuat akun.
- Setiap pemain dapat melihat saldonya dari perangkat sendiri.
- Pemain dapat mengajukan transaksi dan saldo baru berubah setelah bankir menyetujuinya.
- Bankir dapat mencatat transaksi manual dan melakukan koreksi saldo.
- Riwayat menunjukkan transaksi serta koreksi dengan informasi yang cukup untuk menjelaskan perubahan saldo.
- Sistem bekerja antarperangkat saat terhubung ke internet.
- Penggunaan dapat dimulai tanpa biaya, dengan catatan layanan gratis memiliki batas dan ketentuan masing-masing.
