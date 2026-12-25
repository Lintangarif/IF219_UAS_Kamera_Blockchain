# DESIGN.md - PhotoRegistry ITTS (Kamera Verifikasi Integritas Foto)

## Identity & Direction
- **Product Name**: PhotoRegistry ITTS
- **Header Brand Asset**: Logo resmi Institut Teknologi Tangerang Selatan (`frontend/assets/itts_logo.png`) berdampingan dengan teks nama aplikasi `PhotoRegistry ITTS` dan sublabel `IF219 · Verifikasi Integritas Foto`.
- **Visual Language**: Arsip optik (terang bergaya lembar arsip laboratorium dengan kertas hangat, tinta gelap, aksen hijau gelap + mode gelap arang optik melalui tombol toggle terang/gelap).
- **Dial**: `ENERGY 1 / RHYTHM 2 / MOTION 1`
  - **ENERGY 1**: Tenang, objektif, dan terukur layaknya alat bukti digital. Tidak ada gradien mencolok, glow berlebih, atau klaim pemasaran.
  - **RHYTHM 2**: Komposisi terstruktur dengan variasi nyata antarbagian: lembar kerja kamera dua kolom asimetris (jendela bidik optik dominan di kiri, panel kontrol dan hasil hash di kanan), area verifikasi dropzone terpusat dengan kartu hasil empat status, serta tabel riwayat pencatatan sesi dan batas pembuktian.
  - **MOTION 1**: Transisi warna/border cepat saat hover dan focus saja; tidak ada animasi mengambang, memantul, atau pulsing tanpa henti.

## Palette (Max 2 Core Colors + 1 Accent, Neutral Base)
Seluruh pasangan teks dan batas interaktif wajib diverifikasi melalui `contrast-check.py` (>= 4.5:1 teks normal, >= 3:1 teks besar & batas non-teks).

### Mode Terang (Default)
- Base canvas (`--bg`): `#F6F4EE` (kertas arsip hangat)
- Elevated surface (`--surface`): `#FFFFFF`
- Muted surface (`--surface-alt`): `#ECE8DE`
- Primary ink (`--text`): `#181C19`
- Secondary ink (`--text-muted`): `#4A524C`
- Interactive border (`--border-strong`): `#6E756F`
- Structural divider (`--border-subtle`): `#D4CFC3`
- Primary accent (`--accent`): `#14532D` (hijau gelap stempel arsip) dengan teks `#FFFFFF`
- Accent hover (`--accent-hover`): `#0D3B20`
- Semantic states (selalu berpasangan dengan label teks & penanda bentuk):
  - Aktif/Cocok: teks `#14532D` di atas `#E6F2EA`, border `#14532D`
  - Dicabut/Peringatan: teks `#7C2D12` di atas `#FCEEE4`, border `#9A3412`
  - Tidak ditemukan/Error: teks `#991B1B` di atas `#FDECEC`, border `#B91C1C`
  - Info/Jaringan: teks `#1E3A5F` di atas `#E8EFF7`, border `#1E3A5F`

### Mode Gelap (Toggle)
- Base canvas (`--bg`): `#121513` (arang optik gelap)
- Elevated surface (`--surface`): `#1B201D`
- Muted surface (`--surface-alt`): `#232A26`
- Primary ink (`--text`): `#F2F0E9`
- Secondary ink (`--text-muted`): `#B8BFB9`
- Interactive border (`--border-strong`): `#7E8880`
- Structural divider (`--border-subtle`): `#303934`
- Primary accent (`--accent`): `#4ADE80` dengan teks tombol `#0A1F12`
- Accent hover (`--accent-hover`): `#22C55E`
- Semantic states (mode gelap):
  - Aktif/Cocok: teks `#86EFAC` di atas `#122B1D`, border `#4ADE80`
  - Dicabut/Peringatan: teks `#FDBA74` di atas `#2E1B10`, border `#FB923C`
  - Tidak ditemukan/Error: teks `#FCA5A5` di atas `#311417`, border `#F87171`
  - Info/Jaringan: teks `#93C5FD` di atas `#142338`, border `#60A5FA`

## Typography & Reasons (R-06, R-31)
- **Display & Headings**: `Georgia, Cambria, "Times New Roman", serif` untuk memberi karakter dokumen arsip resmi yang langsung bekerja offline tanpa memuat font eksternal.
- **UI Body & Controls**: `"Segoe UI", system-ui, -apple-system, sans-serif` dengan skala fluid `clamp()` agar teks terbaca tajam di desktop maupun mobile dan tetap aman saat zoom 200%.
- **Cryptographic Data Only**: `Consolas, "Cascadia Mono", ui-monospace, monospace` khusus untuk hash SHA-256 (`bytes32`), alamat dompet `0x...`, hash transaksi, dan nomor blok agar karakter heksadesimal mudah dicocokkan per digit.

## Identity Motif & Component Rules
- **Identity Motif**: Siku bidik optik (viewfinder corner brackets) di keempat sudut jendela kamera, dipadukan stempel status persegi tegas (`border-radius: 4px`) pada hasil verifikasi on-chain.
- **Border Radius Scale (R-11)**: `8px` untuk panel/kartu utama, `6px` untuk tombol dan input, `4px` untuk label status dan kotak hash; tidak ada pill seragam.
- **Shadow (R-12)**: Hanya pada modal dialog (jika dibuka) dan panel utama yang perlu terangkat halus; sebagian besar elemen datar berbasis border rapi.
- **Responsive Reflow (R-03)**:
  - Desktop (`>= 1024px`): Navigasi atas ringkas + tata letak 2 kolom asimetris (kamera 1.25fr, panel bukti 1fr).
  - Tablet (`680px - 1023px`): Grid 2 kolom seimbang pada kartu metadata, panel kamera menumpuk rapi di atas kontrol bukti.
  - Mobile (`< 680px`): Satu kolom penuh, padding diperkecil, navigasi tab bawah/atas dengan target sentuh minimum `44x44px`, tanpa overflow horizontal pada hash panjang (`overflow-wrap: anywhere`).
