# Kamera Web Verifikasi Integritas Foto Berbasis Ethereum (IF219)

Proyek UAS Mata Kuliah **IF219 Teknologi Blockchain** (Program Studi Informatika, Institut Teknologi Tangerang Selatan, 2026).

## Anggota Kelompok
- Lintang Arif Setianda (1003240023)
- Bayu Dwi Herdianto (1003240004)
- Ratih Zahra Nur Aulia (1003240046)

## Ringkasan Proyek
Aplikasi kamera web desktop yang menghitung hash kriptografis **SHA-256** (`bytes32`) secara lokal dari hasil tangkapan kamera langsung (`getUserMedia` + Canvas), mencatat hash tersebut ke smart contract `PhotoRegistry.sol` di jaringan Ethereum (Hardhat lokal / Sepolia) melalui `ethers.js` + MetaMask, dan menyediakan halaman verifikasi mandiri tanpa biaya gas (`view` call).

Foto asli dan bukti JSON disimpan secara lokal oleh pengguna (off-chain), sedangkan blockchain hanya menyimpan sidik jari digital (hash), alamat pendaftar, waktu blok, dan status pencabutan.

## Status Saat Ini
- [x] Proposal judul proyek, arsitektur, batas pembuktian, dan rencana 9 skenario uji ([docs/Proposal_Kamera_Blockchain.md](docs/Proposal_Kamera_Blockchain.md))
- [x] Diagram arsitektur ([docs/diagram_alur_kamera_blockchain.png](docs/diagram_alur_kamera_blockchain.png))
- [ ] Inisialisasi Hardhat + `contracts/PhotoRegistry.sol`
- [ ] Unit test kontrak dengan Mocha & Chai (`test/`)
- [ ] Aplikasi web kamera & verifikasi (`frontend/`)

## Panduan Lanjut Pengembangan (Tim & AI Agent)
Baca [AGENTS.md](AGENTS.md) terlebih dahulu untuk spesifikasi smart contract, aturan hashing byte-persis, 9 skenario uji wajib, dan konvensi branch Git.
