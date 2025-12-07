# Bot Telegram Converter V2

## Overview
Bot Telegram berbasis Node.js untuk konversi file VCF dan TXT dengan sistem plugin modular, manajemen role, keyboard menu, dan validasi terenkripsi.

## Project Structure
```
├── index.js              # Entry point utama bot
├── config.js             # Konfigurasi bot (token, owner ID)
├── database.json         # Database user JSON
├── package.json          # Dependencies
├── commands/             # Folder plugin commands
│   ├── owner-setrole.js      # Set role user (owner only)
│   ├── user-start.js         # /start + keyboard menu
│   ├── user-help.js          # /help - daftar perintah
│   ├── user-me.js            # /me - profil user
│   ├── user-status.js        # /status - statistik bot
│   ├── user-setting.js       # /setting - pengaturan user
│   ├── user-vip.js           # /vip - info upgrade VIP
│   ├── vip-tovcf.js          # /to_vcf - Konversi TXT ke VCF
│   ├── vip-totxt.js          # /to_txt - Konversi VCF ke TXT
│   ├── vip-admin.js          # /admin - Format kontak admin
│   ├── vip-manual.js         # /manual - Input kontak manual
│   ├── vip-add.js            # /add - Tambah kontak ke file
│   ├── vip-delete.js         # /delete - Hapus kontak dari file
│   ├── vip-renamectc.js      # /renamectc - Ganti nama kontak
│   ├── vip-renamefile.js     # /renamefile - Ganti nama file
│   ├── vip-merge.js          # /merge - Gabung file VCF/TXT
│   ├── vip-split.js          # /split - Pecah file VCF
│   ├── vip-count.js          # /count - Hitung kontak
│   ├── vip-nodup.js          # /nodup - Hapus duplikat
│   ├── vip-getname.js        # /getname - Ekstrak nama
│   ├── vip-generate.js       # /generate - Generate kontak
│   └── vip-getcontent.js     # /getcontent - Ekstrak konten
└── logs.txt              # Log aktivitas bot
```

## Keyboard Menu Layout
```
Baris 1: /to_vcf    /to_txt    /admin    /manual
Baris 2: /add       /delete    /renamectc /renamefile
Baris 3: /merge     /split     /count    /nodup
Baris 4: /getname   /generate  /getcontent /setting
Baris 5: /status    /vip       /help
```

## Features
- **Keyboard Menu**: Reply keyboard dengan akses cepat ke semua fitur
- **Sistem Plugin Modular**: Hot-reload otomatis saat file command diubah
- **Role Management**: 3 level (owner, admin, vip, user) dengan durasi expire
- **Auto Role Expire Check**: Cek otomatis role yang expired
- **Logging System**: Log semua command dan aktivitas
- **Database JSON**: Penyimpanan data user

## Commands

### Konversi File
- `/to_vcf` - Konversi TXT ke VCF
- `/to_txt` - Konversi VCF ke TXT
- `/admin` - Format kontak khusus admin
- `/manual` - Input kontak manual (msg to txt)

### Edit Kontak
- `/add` - Tambah kontak ke file
- `/delete` - Hapus kontak dari file
- `/renamectc` - Ganti nama kontak
- `/renamefile` - Ganti nama file

### Kelola File
- `/merge` - Gabungkan beberapa file (VCF/TXT)
- `/split` - Pecah file VCF (dengan fitur lanjutan)
- `/count` - Hitung jumlah kontak
- `/nodup` - Hapus kontak duplikat

### Ekstrak Data
- `/getname` - Ekstrak nama dari file
- `/generate` - Generate kontak otomatis
- `/getcontent` - Ekstrak konten file

### Pengaturan
- `/setting` - Pengaturan user
- `/status` - Lihat status bot
- `/vip` - Info upgrade VIP
- `/menu` - Tampilkan keyboard menu
- `/help` - Daftar semua perintah

### Owner Commands
- `/setrole [userID] [role] [durasi]` - Set role user
  - Contoh: `/setrole 123456789 vip 30h`
  - Durasi: j (jam), h (hari), m (bulan), y (tahun), 0 (permanen)

## Configuration
Konfigurasi bot ada di `config.js`:
- `token`: Telegram Bot Token dari @BotFather
- `owner`: Array ID Telegram owner

## Environment Variables
- `TELEGRAM_BOT_TOKEN`: Token bot Telegram (required)

## Recent Changes
- 2025-12-07: Upgrade bot dengan keyboard menu, unified /split dan /merge commands
