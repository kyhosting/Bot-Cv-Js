# Bot Telegram Converter V2

## Overview
Bot Telegram berbasis Node.js untuk konversi file VCF dan TXT dengan sistem plugin modular, manajemen role, logging, dan validasi terenkripsi.

## Project Structure
```
├── index.js              # Entry point utama bot
├── config.js             # Konfigurasi bot (token, owner ID)
├── database.json         # Database user JSON
├── package.json          # Dependencies
├── .gitignore           # Git ignore file
├── commands/             # Folder plugin commands
│   ├── owner-setrole.js      # Set role user (owner only)
│   ├── user-start.js         # /start command
│   ├── user-me.js            # /me - profil user
│   ├── user-stats.js         # /stats - statistik bot
│   ├── vip-txttovcf.js       # Konversi TXT ke VCF
│   ├── vip-vcftotxt.js       # Konversi VCF ke TXT
│   ├── vip-gabungvcf.js      # Gabung multiple VCF
│   ├── vip-gabungtxt.js      # Gabung multiple TXT
│   ├── vip-potongvcf.js      # Potong VCF per jumlah kontak
│   ├── vip-potonglanjutan.js # Potong lanjutan dengan kontrol penomoran
│   ├── vip-bagivcf.js        # Bagi VCF menjadi beberapa file
│   ├── vip-bagilanjutan.js   # Bagi lanjutan dengan kontrol penomoran
│   ├── vip-cekkontak.js      # Cek nama kontak di VCF
│   ├── vip-createadmin.js    # Buat VCF kontak admin
│   └── vip-msgtotxt.js       # Ubah pesan menjadi TXT
└── logs.txt              # Log aktivitas bot
```

## Features
- **Sistem Plugin Modular**: Hot-reload otomatis saat file command diubah
- **Role Management**: 3 level (owner, VIP, user) dengan durasi expire
- **Auto Role Expire Check**: Cek otomatis setiap jam
- **Logging System**: Log semua command, callback query, dan inline query
- **Database JSON**: Backup otomatis harian

## Commands

### User Commands
- `/start` - Memulai bot dan registrasi
- `/me` - Lihat profil dan role
- `/stats` - Statistik bot

### Owner Commands
- `/setrole [userID] [role] [durasi]` - Set role user (contoh: `/setrole 123456789 vip 30h`)
  - Durasi: j (jam), h (hari), m (bulan), y (tahun), 0 (permanen)

### VIP Commands
- `/txttovcf` - Konversi file TXT ke VCF
- `/vcftotxt` - Konversi file VCF ke TXT
- `/gabungvcf` - Gabung beberapa file VCF
- `/gabungtxt` - Gabung beberapa file TXT
- `/potongvcf` - Potong VCF berdasarkan jumlah kontak per file
- `/potonglanjutan` - Potong VCF dengan kontrol penomoran lanjutan
- `/bagivcf` - Bagi VCF menjadi beberapa bagian
- `/bagilanjutan` - Bagi VCF dengan kontrol penomoran lanjutan
- `/ceknamakontak` - Cek nama-nama kontak dalam file VCF
- `/createadmin` - Buat file VCF kontak admin
- `/msgtotxt` - Ubah pesan teks menjadi file TXT

## Configuration
Konfigurasi bot ada di `config.js`:
- `token`: Telegram Bot Token dari @BotFather
- `owner`: Array ID Telegram owner

## Environment Variables
- `TELEGRAM_BOT_TOKEN`: Token bot Telegram (required)

## Recent Changes
- 2025-12-07: Initial clone dari repository Bot-Cv-V2
