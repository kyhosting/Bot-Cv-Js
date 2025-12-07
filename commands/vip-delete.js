import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/delete$/i, (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const role = bot.getRole(userId);

    if (!["owner", "admin", "vip"].includes(role)) {
      return bot.sendMessage(
        chatId,
        "Kamu tidak punya akses ke fitur ini.\n\nHubungi @oktodev untuk upgrade ke VIP.",
        { parse_mode: "HTML" }
      );
    }

    sessions[userId] = { step: 1 };
    bot.sendMessage(
      chatId,
      `<b>HAPUS KONTAK DARI FILE</b>

Kirim file .vcf yang ingin kamu hapus kontaknya.

Ketik <code>batal</code> untuk membatalkan.`,
      { parse_mode: "HTML" }
    );
  });

  bot.on("message", async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text?.trim();
    const session = sessions[userId];
    if (!session) return;

    if (session.step === 1) {
      if (/^batal$/i.test(text)) {
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      if (!msg.document || !msg.document.file_name.endsWith(".vcf")) {
        return bot.sendMessage(chatId, "Kirim file dengan ekstensi .vcf!");
      }

      try {
        const fileId = msg.document.file_id;
        const file = await bot.getFile(fileId);
        const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${file.file_path}`;
        const res = await fetch(fileUrl);
        const buffer = Buffer.from(await res.arrayBuffer());
        const localPath = path.join(process.cwd(), `temp_${userId}_${Date.now()}.vcf`);

        fs.writeFileSync(localPath, buffer);
        session.file = localPath;
        session.originalName = msg.document.file_name.replace(".vcf", "");
        session.step = 2;

        bot.sendMessage(
          chatId,
          `<b>Masukkan nomor yang ingin dihapus:</b>

Pisahkan dengan spasi jika lebih dari satu.
Contoh: 628123456789 628987654321`,
          { parse_mode: "HTML" }
        );
      } catch (err) {
        console.error("Gagal mengunduh file:", err);
        bot.sendMessage(chatId, "Gagal mengunduh file. Coba lagi.");
        delete sessions[userId];
      }
      return;
    }

    if (session.step === 2) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const numbersToDelete = text.split(/\s+/).map(n => n.replace(/\D/g, "")).filter(Boolean);
      if (numbersToDelete.length === 0) {
        return bot.sendMessage(chatId, "Tidak ada nomor yang ditemukan!");
      }

      try {
        const data = fs.readFileSync(session.file, "utf8");
        const contacts = data
          .split(/END:VCARD\s*/i)
          .filter(Boolean)
          .map((x) => x.trim() + "\nEND:VCARD");

        const originalCount = contacts.length;
        const filteredContacts = contacts.filter((c) => {
          const telMatch = c.match(/TEL[^:]*:(\+?\d+)/i);
          if (!telMatch) return true;
          const phone = telMatch[1].replace(/\D/g, "");
          return !numbersToDelete.some(del => phone.includes(del) || del.includes(phone));
        });

        const deletedCount = originalCount - filteredContacts.length;

        if (deletedCount === 0) {
          cleanupFile(session.file);
          delete sessions[userId];
          return bot.sendMessage(chatId, "Tidak ada kontak yang cocok dengan nomor yang diminta.");
        }

        const outputPath = path.join(process.cwd(), `${session.originalName}_deleted.vcf`);
        fs.writeFileSync(outputPath, filteredContacts.join("\n"));

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>Kontak berhasil dihapus!</b>

Sebelum: ${originalCount} kontak
Sesudah: ${filteredContacts.length} kontak
Dihapus: ${deletedCount} kontak`,
          { parse_mode: "HTML" }
        );

        cleanupFile(outputPath);
        cleanupFile(session.file);
      } catch (err) {
        console.error("Gagal menghapus kontak:", err);
        bot.sendMessage(chatId, "Gagal menghapus kontak.");
      }

      delete sessions[userId];
    }
  });
}

function cleanupFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {}
}
