# Pengajuan judul proyek Teknologi Blockchain

IF219 Teknologi Blockchain · Program Studi Informatika ITTS · 2026

| Nama | NIM | Peran |
|---|---|---|
| Lintang Arif Setianda | 1003240023 | Ketua |
| Bayu Dwi Herdianto | 1003240004 | Anggota |
| Ratih Zahra Nur Aulia | 1003240046 | Anggota |

## 1. Judul proyek

**Rancang Bangun Aplikasi Kamera Web untuk Pencatatan dan Verifikasi Integritas Foto Digital Berbasis Blockchain Ethereum**

## 2. Alasan pemilihan tema

Foto yang tersimpan dalam catatan harian bisa memiliki beberapa versi. Pengguna mungkin menyimpan hasil jepretan di laptop, memotongnya untuk dibagikan, lalu menerima kembali salinan yang sudah dikompresi. Meski tampak serupa, isi berkasnya bisa berbeda. Saat membuka kembali arsip, pengguna perlu cara untuk mengenali berkas yang dahulu ia simpan.

Kami mengusulkan aplikasi kamera web yang menghitung sidik jari digital (*hash*) SHA-256 setiap kali pengguna mengambil foto. **Pengguna hanya dapat mendaftarkan hasil jepretan langsung dari kamera aplikasi.** Jika pengguna memilih foto dari galeri atau penyimpanan perangkat, aplikasi hanya menyediakan fungsi verifikasi. Alur yang sama dapat digunakan untuk catatan harian, dokumentasi kegiatan, maupun laporan pengamatan lapangan.

Untuk arsip pribadi, pengguna bisa menyimpan hash di perangkatnya. Manfaat Ethereum lebih terasa ketika pengguna membagikan foto kepada orang lain. Misalnya, dosen yang menerima foto pengamatan dapat mencocokkan berkas dengan catatan transaksi yang diberikan mahasiswa. Pada jaringan publik, dosen dapat memeriksa catatan tersebut tanpa meminta akses ke arsip pribadi mahasiswa atau bergantung pada pengelola aplikasi.

Kami mengadaptasi pemisahan antara data yang tersimpan di blockchain dan berkas yang disimpan di luar blockchain dari penelitian tentang verifikasi sertifikat [1] dan penyimpanan dokumen [2]. Pengguna menyimpan foto asli di perangkatnya. Kontrak menyimpan hash foto, alamat dompet pendaftar, waktu blok, dan status pencabutan. Keterangan pribadi tetap di perangkat dan tidak ikut dalam transaksi.

## 3. Alur kerja dan batas verifikasi

### 3.1 Pencatatan melalui kamera

1. Pengguna memberi izin akses kamera di peramban desktop, lalu mengambil foto.
2. Peramban membuat satu berkas gambar dari hasil tangkapan kamera. Aplikasi menghitung SHA-256 dari berkas yang sama persis dengan yang akan diunduh pengguna. Aplikasi tidak mengubah format atau mengompres ulang foto setelah menghitung hash.
3. Pengguna menyetujui transaksi melalui MetaMask. Aplikasi mengirim hash ke kontrak `PhotoRegistry.sol` melalui ethers.js.
4. Setelah transaksi berhasil, aplikasi menampilkan bukti pencatatan. Pengguna dapat menyimpan foto beserta bukti dalam format JSON yang memuat hash foto, hash transaksi, nomor blok, identitas jaringan, dan alamat kontrak.

Jika pengguna menolak transaksi atau transaksi gagal, aplikasi tetap menyediakan foto untuk diunduh dan memberi tahu pengguna bahwa pencatatan belum berhasil.

### 3.2 Verifikasi berkas dari perangkat

Pengguna memilih foto di halaman verifikasi. Peramban menghitung SHA-256 secara lokal, lalu membaca catatan pada jaringan dan alamat kontrak yang dipilih. Pemeriksaan ini tidak mengirim berkas gambar dan tidak membuat transaksi baru.

| Hasil pemeriksaan | Arti bagi pengguna |
|---|---|
| Terdaftar dan aktif | Hash berkas cocok dengan catatan yang masih aktif. |
| Terdaftar dan dicabut | Hash cocok, tetapi dompet pendaftar telah mencabut catatannya. Riwayat transaksi tetap tersedia. |
| Hash tidak ditemukan | Kontrak yang diperiksa tidak memiliki catatan untuk hash tersebut. Berkas mungkin belum pernah didaftarkan atau sudah berubah. |
| Pemeriksaan gagal | Aplikasi tidak berhasil membaca kontrak. Pengguna perlu memeriksa koneksi dan jaringan sebelum mencoba lagi. |

Jika pemeriksa ingin mencocokkan foto dengan transaksi tertentu, ia perlu membandingkan hash berkas dengan hash foto pada peristiwa `PhotoRegistered` dalam transaksi acuan. Foto hasil edit dapat memiliki catatan aktif tersendiri dengan hash yang berbeda.

### 3.3 Batas pembuktian

Aturan pengambilan langsung berlaku di antarmuka aplikasi. Kontrak menerima hash dan alamat pengirim. Seseorang yang memanggil kontrak secara langsung tetap dapat mengirim hash berkas dari luar aplikasi. Kamera juga dapat memotret ulang gambar buatan AI yang tampil di layar.

Karena itu, hasil verifikasi hanya menunjukkan kecocokan berkas dengan catatan yang diperiksa. Sistem tidak memastikan siapa fotografernya, apakah peristiwa dalam gambar benar-benar terjadi, atau apakah gambar berasal dari kamera fisik tertentu. Waktu yang tercatat mengikuti blok yang memuat transaksi dan bisa berbeda dari waktu pengambilan foto [4]. Pembahasan asal-usul media dalam spesifikasi C2PA [3] menjadi rujukan untuk membedakan pertanyaan tersebut dari pemeriksaan integritas berkas.

## 4. Arsitektur dan kontrak pintar

| Komponen | Teknologi dan fungsi |
|---|---|
| Kamera dan antarmuka | HTML, CSS, dan JavaScript menggunakan `getUserMedia()` untuk mengakses kamera serta Canvas untuk mengambil gambar. |
| Penghitungan hash | Web Crypto API menghitung SHA-256 dari isi berkas. Kontrak menerima hasilnya dalam tipe `bytes32`. |
| Koneksi Ethereum | ethers.js membaca kontrak dan mengirim transaksi yang disetujui pengguna melalui MetaMask. |
| Penyimpanan lokal | Pengguna menyimpan foto, bukti JSON, dan keterangan pribadi. Hash di blockchain tidak dapat memulihkan foto yang hilang. |
| Pengujian | Kelompok menggunakan Hardhat untuk jaringan lokal serta Mocha dan Chai untuk menguji kontrak [5]. Sepolia menjadi pilihan untuk demonstrasi verifikasi oleh pihak lain. |

### Logika PhotoRegistry.sol

Kontrak menggunakan hash foto sebagai kunci `mapping`. Setiap `PhotoRecord` memuat alamat pendaftar, waktu pencatatan, dan status pencabutan. Kontrak mengambil alamat pendaftar dari `msg.sender` dan waktu pencatatan dari `block.timestamp` [4].

| Fungsi | Aturan kontrak |
|---|---|
| `registerPhoto(bytes32 hash)` | Menolak hash yang pernah terdaftar, termasuk yang sudah dicabut. Jika berhasil, kontrak menyimpan catatan dan menerbitkan peristiwa `PhotoRegistered`. |
| `verifyPhoto(bytes32 hash)` | Membaca keberadaan catatan, alamat pendaftar, waktu blok, dan status pencabutan tanpa mengubah data kontrak. |
| `revokePhoto(bytes32 hash)` | Hanya dompet pendaftar yang dapat mencabut catatan aktif. Kontrak menandainya sebagai dicabut dan menerbitkan peristiwa `PhotoRevoked`. |

## 5. Rencana pengujian

Kelompok akan menguji alur kamera dan verifikasi di peramban, lalu menguji aturan kontrak secara terpisah di jaringan lokal.

| Skenario | Hasil yang diharapkan |
|---|---|
| Pengguna memilih foto dari perangkat. | Aplikasi hanya menawarkan verifikasi dan tidak meminta tanda tangan transaksi. |
| Pengguna mengambil foto lalu menolak transaksi di MetaMask. | Aplikasi tidak menampilkan bukti keberhasilan. Foto masih dapat diunduh. |
| Pengguna mendaftarkan foto dan memeriksa kembali hasil unduhan. | Hash berkas cocok dengan catatan aktif dan peristiwa pada transaksi acuan. |
| Pengguna mengganti nama berkas tanpa mengubah isinya. | Hash tetap cocok. |
| Pengguna mengubah satu piksel atau mengompres ulang berkas hingga isinya berubah. | Hash berbeda dari transaksi acuan. Aplikasi tidak menyimpulkan penyebab perubahan. |
| Dompet kedua mencoba mencabut catatan milik dompet pertama. | Kontrak menolak transaksi dan catatan tetap aktif. |
| Pendaftar mencabut catatan, lalu mencoba mendaftarkan ulang hash yang sama. | Riwayat pencabutan tetap terlihat dan kontrak menolak pendaftaran ulang. |
| Penguji mengirim hash baru langsung ke kontrak lokal tanpa membuka kamera. | Kontrak menerima hash. Uji ini menunjukkan batas aturan kamera pada antarmuka. |
| Koneksi ke jaringan terputus saat verifikasi. | Aplikasi melaporkan kegagalan pemeriksaan dan tidak memberi kesimpulan tentang berkas. |

## 6. Pembagian tugas

| Anggota | Tanggung jawab |
|---|---|
| Lintang Arif Setianda | Merancang arsitektur, menulis kontrak Solidity, menyiapkan Hardhat, dan menghubungkan aplikasi ke kontrak melalui ethers.js. |
| Bayu Dwi Herdianto | Menulis pengujian kontrak dengan Mocha dan Chai, menguji perubahan berkas, serta mendokumentasikan hasilnya. |
| Ratih Zahra Nur Aulia | Membuat antarmuka kamera dan halaman verifikasi, menangani penyimpanan berkas, serta menyusun laporan akhir. |

## 7. Daftar pustaka

1. T. W. Danuartha, I. R. Wulandari, dan Y. Pristyanto. [Hybrid Architecture for Digital Certificate Verification using Ethereum Smart Contract and SHA-256](https://sistemasi.ftik.unisi.ac.id/index.php/stmsi/article/view/6538/0). *Sistemasi: Jurnal Sistem Informasi*, 15(11), 4359–4369, 2026.
2. A. M. Pangidoan, P. W. Buana, dan F. Purnama. [Prototype of Implementation of Smart Contract for Blockchain-Based Document Storage](https://jurnal.polibatam.ac.id/index.php/JAIC/article/view/9493). *Journal of Applied Informatics and Computing*, 9(4), 1242–1253, 2025.
3. Coalition for Content Provenance and Authenticity. [C2PA Technical Specification](https://spec.c2pa.org/), versi 2.2, Mei 2025.
4. Ethereum Foundation. [Solidity Documentation, Units and Globally Available Variables](https://docs.soliditylang.org/en/latest/units-and-global-variables.html).
5. Nomic Foundation. [Hardhat Documentation](https://hardhat.org/docs).
