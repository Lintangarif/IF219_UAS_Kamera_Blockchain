# PhotoRegistry ITTS (IF219 Teknologi Blockchain)

Aplikasi kamera web untuk pencatatan dan verifikasi integritas foto digital berbasis smart contract Ethereum (`PhotoRegistry.sol`), dibuat untuk proyek akhir (UAS) Mata Kuliah **IF219 Teknologi Blockchain** di Program Studi Informatika, Institut Teknologi Tangerang Selatan (ITTS).

## Anggota Kelompok
- Lintang Arif Setianda (1003240023)
- Bayu Dwi Herdianto (1003240004)
- Ratih Zahra Nur Aulia (1003240046)

## Ringkasan Fitur
- **Kamera Langsung & SHA-256 Byte-Persis**: mengambil foto dari webcam via `getUserMedia()` + HTML5 `<canvas>`, menghitung hash SHA-256 (`bytes32`) dari objek PNG `Blob` yang persis sama dengan berkas unduhan.
- **Pencatatan On-Chain & Bukti JSON**: mengirim hash ke `PhotoRegistry.registerPhoto(bytes32)` melalui `ethers.js` (mendukung MetaMask dan Mode Uji Node Hardhat Lokal), lalu mengunduh foto asli (`.png`) dan bukti lokal (`.json`).
- **Verifikasi Mandiri 0 Gas**: berkas dari penyimpanan perangkat hanya diarahkan ke halaman Verifikasi, di-hash lokal di browser, dan dicocokkan melalui `verifyPhoto(bytes32)` (serta pemeriksaan opsional event `PhotoRegistered` pada hash transaksi acuan) dengan 4 status eksplisit (`Terdaftar dan aktif`, `Terdaftar dan dicabut`, `Hash tidak ditemukan`, `Pemeriksaan gagal`).
- **Pencabutan Berbasis Kepemilikan**: hanya dompet pendaftar asli yang dapat memanggil `revokePhoto(bytes32)`. Hash yang sudah dicabut tetap tersimpan riwayatnya dan ditolak bila didaftarkan ulang.
- **Antarmuka Aksesibel & Responsif**: mendukung toggle mode terang/gelap (terverifikasi WCAG AA), navigasi keyboard (`Tab`, `Enter`, `Escape`), serta tata letak desktop, tablet, dan seluler.

## Prasyarat
- Node.js 20+ dan npm 10+
- Browser modern (Microsoft Edge / Chrome / Firefox) dengan kamera (opsional: ekstensi MetaMask)

## Cara Menjalankan & Menguji (End-to-End Lokal)
*(Di Windows PowerShell, jika skrip `npm` diblokir execution policy, awali dengan `cmd /c "..."`.)*

### 1. Instalasi Dependensi & Pengujian Unit Smart Contract
```powershell
npm install
npm run compile
npm test
```
Seluruh 10 kasus uji Mocha & Chai pada `test/PhotoRegistry.test.js` akan berjalan tanpa perlu node terpisah.

### 2. Jalankan Node Ethereum Lokal & Deploy Kontrak
Buka **Terminal 1** dan biarkan tetap berjalan:
```powershell
npm run node
```

Buka **Terminal 2** untuk deploy `PhotoRegistry.sol` (otomatis memperbarui `frontend/contract-config.json`) lalu jalankan frontend:
```powershell
npm run deploy:local
npm run serve
```

### 3. Buka Aplikasi di Browser
1. Buka `http://127.0.0.1:4175`.
2. Klik **Hubungkan Dompet**, lalu pilih:
   - **MetaMask** (arahkan jaringan MetaMask ke RPC `http://127.0.0.1:8545`, Chain ID `31337`, dan impor salah satu akun uji dari Terminal 1), atau
   - **Mode Node Hardhat Lokal** untuk pengujian langsung tanpa ekstensi (dapat berpindah Akun #0 dan Akun #1 maupun menyimulasikan penolakan transaksi).
3. Ambil foto di tab **Kamera**, klik **Catat Hash ke Blockchain**, unduh foto asli, lalu uji di tab **Verifikasi** dan **Riwayat & Cabut**.

## Struktur Repository
```text
IF219_UAS_Kamera_Blockchain/
|-- AGENTS.md                   # Panduan konteks untuk AI agent & kolaborasi tim
|-- DESIGN.md                   # Arah visual, palet warna WCAG AA, dan dial UI
|-- README.md
|-- hardhat.config.js
|-- package.json
|-- contracts/
|   `-- PhotoRegistry.sol       # Smart contract Solidity 0.8.24
|-- scripts/
|   `-- deploy.js               # Deploy otomatis + generator frontend/contract-config.json
|-- test/
|   `-- PhotoRegistry.test.js   # 10 unit test Mocha + Chai
|-- frontend/
|   |-- index.html              # SPA 4 tab (Kamera, Verifikasi, Riwayat & Cabut, Batas Bukti)
|   |-- styles.css              # Tema terang/gelap + 3 breakpoint responsif
|   |-- app.js                  # getUserMedia, Web Crypto SHA-256, ethers.js v6
|   |-- server.mjs              # Server lokal offline (menyajikan ethers.js dari node_modules)
|   `-- assets/itts_logo.png
`-- docs/
    |-- IF219_UAS_Kamera_Blockchain_KelompokLintang.pdf   # Laporan UAS lengkap (maks 12 halaman)
    |-- IF219_UAS_Kamera_Blockchain_KelompokLintang.docx
    |-- Proposal_Kamera_Blockchain.md
    |-- diagram_alur_kamera_blockchain.png
    |-- diagram_state_photoregistry.png
    `-- screenshots/            # Bukti uji end-to-end aktual di browser
```
