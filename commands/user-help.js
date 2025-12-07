export default function (bot) {
  bot.onText(/^\/help$/, (msg) => {
    const chatId = msg.chat.id;
    const role = bot.getRole(msg.from.id);

    const helpText = `
<b>Daftar Perintah Bot</b>

<b>Konversi File:</b>
/to_vcf - Konversi TXT ke VCF
/to_txt - Konversi VCF ke TXT
/admin - Format kontak khusus admin
/manual - Input kontak manual (msg to txt)

<b>Edit Kontak:</b>
/add - Tambah kontak ke file
/delete - Hapus kontak dari file
/renamectc - Ganti nama kontak
/renamefile - Ganti nama file

<b>Kelola File:</b>
/merge - Gabungkan beberapa file (VCF/TXT)
/split - Pecah file VCF (dengan lanjutan)
/count - Hitung jumlah kontak
/nodup - Hapus kontak duplikat

<b>Ekstrak Data:</b>
/getname - Ekstrak nama dari file
/generate - Generate kontak otomatis
/getcontent - Ekstrak konten file

<b>Pengaturan:</b>
/setting - Pengaturan user
/status - Lihat status bot
/vip - Info upgrade VIP
/menu - Tampilkan keyboard menu

<b>Role kamu:</b> <code>${role}</code>
    `.trim();

    bot.sendMessage(chatId, helpText, { parse_mode: "HTML" });
  });
}
