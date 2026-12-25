# AGENTS.md - Kamera Web Verifikasi Integritas Foto Berbasis Ethereum (IF219 Blockchain)

Panduan konteks dan aturan kerja untuk AI coding agent serta anggota tim saat membangun prototipe UAS Teknologi Blockchain.

## 1. Konteks Proyek
- **Mata Kuliah**: IF219 Teknologi Blockchain (Program Studi Informatika ITTS, 2026)
- **Judul**: Rancang Bangun Aplikasi Kamera Web untuk Pencatatan dan Verifikasi Integritas Foto Digital Berbasis Blockchain Ethereum
- **Masalah Utama**: Di era konten generatif dan mudahnya penyuntingan/kompresi gambar, pengguna dan penerima foto membutuhkan cara independen untuk membuktikan bahwa sebuah berkas foto tidak berubah sejak dicatat, tanpa bergantung pada server pusat.
- **Anggota Kelompok & Pembagian Tugas**:
  - Lintang Arif Setianda (1003240023): Arsitektur, kontrak `PhotoRegistry.sol`, setup Hardhat, integrasi `ethers.js`.
  - Bayu Dwi Herdianto (1003240004): Unit test kontrak (Mocha + Chai), uji perubahan berkas/piksel, dokumentasi pengujian.
  - Ratih Zahra Nur Aulia (1003240046): Antarmuka kamera (`getUserMedia` + Canvas), halaman verifikasi, unduh foto + bukti JSON, laporan akhir.
- **Dokumen Acuan**: Lihat [docs/Proposal_Kamera_Blockchain.md](docs/Proposal_Kamera_Blockchain.md) dan [docs/diagram_alur_kamera_blockchain.png](docs/diagram_alur_kamera_blockchain.png).

## 2. Tech Stack yang Disepakati (Jaga Tetap Ringan, Hindari Over-Engineering)
- **Target Demo**: Web desktop (browser modern dengan webcam, tidak perlu Flutter/mobile).
- **Smart Contract**: Solidity (`^0.8.20` atau stabil terbaru yang cocok dengan Hardhat).
- **Toolchain & Testing**: Hardhat (jaringan lokal untuk dev & demo utama, opsional Sepolia testnet), Mocha + Chai.
- **Frontend**: HTML, CSS, JavaScript (atau Vite ringan jika diperlukan) dengan:
  - `navigator.mediaDevices.getUserMedia()` + HTML5 `<canvas>` untuk tangkap foto langsung.
  - Web Crypto API (`crypto.subtle.digest('SHA-256', ...)`) untuk menghasilkan hash `bytes32`.
  - `ethers.js` v6 + MetaMask untuk transaksi (`registerPhoto`, `revokePhoto`) dan read call gratis (`verifyPhoto`).
- **Penyimpanan Berkas**: Off-chain / lokal di perangkat pengguna (foto asli + file bukti JSON). Jangan simpan gambar di blockchain dan tidak wajib IPFS kecuali diminta eksplisit.

## 3. Spesifikasi Smart Contract (`contracts/PhotoRegistry.sol`)
Kontrak menyimpan mapping `bytes32 => PhotoRecord`:
```solidity
struct PhotoRecord {
    address creator;
    uint256 timestamp;
    bool exists;
    bool revoked;
}
```
Aturan wajib:
1. `registerPhoto(bytes32 photoHash)`:
   - Tolak jika `photoHash == bytes32(0)` atau hash sudah pernah terdaftar (`exists == true`), **termasuk jika sebelumnya sudah dicabut**.
   - Simpan `creator = msg.sender`, `timestamp = block.timestamp`, `exists = true`, `revoked = false`.
   - Emit event `PhotoRegistered(bytes32 indexed photoHash, address indexed creator, uint256 timestamp)`.
2. `verifyPhoto(bytes32 photoHash) external view returns (bool exists, address creator, uint256 timestamp, bool revoked)`:
   - Read-only (0 gas), mengembalikan status catatan.
3. `revokePhoto(bytes32 photoHash)`:
   - Hanya `msg.sender == record.creator` yang boleh mencabut.
   - Tolak jika belum terdaftar atau sudah dicabut.
   - Set `revoked = true` dan emit `PhotoRevoked(bytes32 indexed photoHash, address indexed creator, uint256 timestamp)`.

## 4. Aturan Alur Aplikasi & Batas Pembuktian (Wajib Jujur Secara Teknis)
1. **Hash dari byte persis**: Hitung SHA-256 dari `Blob`/`ArrayBuffer` berkas gambar **yang sama persis** dengan berkas yang diunduh pengguna. Jangan re-encode atau kompres ulang setelah hashing.
2. **Pemisahan mode di UI**:
   - Halaman/Tab **Kamera**: hanya mendaftarkan hasil jepretan langsung dari kamera aplikasi.
   - Halaman/Tab **Verifikasi**: menerima upload berkas dari perangkat, menghitung SHA-256 lokal di browser, lalu memanggil `verifyPhoto(hash)` tanpa mengirim file ke server dan tanpa transaksi gas.
3. **Empat status hasil verifikasi di UI**:
   - `Terdaftar dan aktif` (`exists && !revoked`)
   - `Terdaftar dan dicabut` (`exists && revoked`)
   - `Hash tidak ditemukan` (`!exists`)
   - `Pemeriksaan gagal` (error koneksi / RPC / kontrak tidak dapat dibaca; jangan menyimpulkan status berkas).
4. **Bukti JSON lokal**: Setelah transaksi sukses, sediakan unduhan foto asli + berkas JSON berisi `photoHash`, `txHash`, `blockNumber`, `chainId`, `contractAddress`, dan `creator`. Jika transaksi ditolak MetaMask atau gagal, foto tetap bisa diunduh dengan status belum tercatat.
5. **Batas pembuktian**: Jangan mengklaim sistem membuktikan identitas fotografer, keaslian adegan dunia nyata, atau mencegah foto layar AI. Verifikasi hanya membuktikan integritas byte berkas terhadap catatan blok (rujukan batas: C2PA).

## 5. Struktur Folder Implementasi (Sudah Selesai)
```text
IF219_UAS_Kamera_Blockchain/
|-- AGENTS.md
|-- DESIGN.md
|-- README.md
|-- .gitignore
|-- package.json & hardhat.config.js
|-- contracts/
|   `-- PhotoRegistry.sol
|-- scripts/
|   `-- deploy.js
|-- test/
|   `-- PhotoRegistry.test.js
|-- frontend/
|   |-- index.html, styles.css, app.js, server.mjs
|   `-- assets/itts_logo.png
`-- docs/
    |-- IF219_UAS_Kamera_Blockchain_KelompokLintang.pdf
    |-- IF219_UAS_Kamera_Blockchain_KelompokLintang.docx
    |-- Proposal_Kamera_Blockchain.md
    |-- diagram_alur_kamera_blockchain.png
    |-- diagram_state_photoregistry.png
    `-- screenshots/
```

### Perintah Verifikasi Cepat
```powershell
cmd /c "npm run compile"
cmd /c "npm test"
# Terminal 1: cmd /c "npm run node"
# Terminal 2: cmd /c "npm run deploy:local" && node frontend/server.mjs
```

## 6. Skenario Pengujian Wajib (Dari Proposal Bagian 5)
Agent atau developer yang mengerjakan implementasi harus memastikan 9 skenario berikut lulus:
1. Upload foto dari perangkat di UI hanya menampilkan verifikasi (tidak memicu registrasi/tanda tangan).
2. Ambil foto lalu tolak transaksi di MetaMask: tidak ada bukti sukses, foto tetap dapat diunduh.
3. Daftar foto lalu verifikasi hasil unduhan: cocok (`Terdaftar dan aktif`) dan cocok dengan event `PhotoRegistered`.
4. Ganti nama berkas tanpa mengubah isi: hash tetap cocok.
5. Ubah 1 piksel atau kompres ulang: hash tidak ditemukan / berbeda.
6. Dompet kedua mencoba `revokePhoto` milik dompet pertama: transaksi revert, catatan tetap aktif.
7. Pendaftar mencabut catatan lalu mencoba `registerPhoto` ulang dengan hash sama: transaksi revert, status tetap dicabut.
8. Panggil `registerPhoto` langsung ke kontrak lokal tanpa kamera: kontrak menerima (bukti empiris batas aturan UI).
9. Koneksi RPC/jaringan terputus saat verifikasi: UI menampilkan `Pemeriksaan gagal`.

## 7. Aturan Keamanan & Lingkungan
- **Jangan pernah commit** private key, seed phrase, `.env`, `node_modules/`, `artifacts/`, `cache/`, atau kunci RPC pribadi.
- Gunakan `.env.example` jika nanti menambah konfigurasi testnet Sepolia.
- Pada Windows PowerShell, jalankan perintah `npm`/`npx` melalui `cmd /c "npm ..."` jika execution policy memblokir skrip `.ps1`.
- Buat branch fitur terpisah (`feat/smart-contract`, `feat/contract-tests`, `feat/web-camera-ui`) sebelum merge ke `main`.
