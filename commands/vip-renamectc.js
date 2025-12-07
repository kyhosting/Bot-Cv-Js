import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/(renamectc|rename)$/i, (msg) => {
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
      `<b>GANTI NAMA KONTAK</b>

Kirim file .vcf yang ingin kamu ganti nama kontaknya.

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
          `<b>Masukkan nama kontak baru:</b>

Contoh: Customer
Hasil: Customer-0001, Customer-0002, dst.`,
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

      const newContactName = text.trim();
      if (!newContactName) {
        return bot.sendMessage(chatId, "Nama kontak tidak boleh kosong!");
      }

      try {
        const data = fs.readFileSync(session.file, "utf8");
        const contacts = data
          .split(/END:VCARD\s*/i)
          .filter(Boolean)
          .map((x) => x.trim() + "\nEND:VCARD");

        const renamedContacts = contacts.map((c, i) => {
          return c.replace(/FN:.*/i, `FN:${newContactName}-${String(i + 1).padStart(4, "0")}`);
        });

        const outputPath = path.join(process.cwd(), `${session.originalName}_renamed.vcf`);
        fs.writeFileSync(outputPath, renamedContacts.join("\n"));

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>Nama kontak berhasil diganti!</b>

Total kontak: ${contacts.length}
Nama baru: ${newContactName}-0001 s/d ${newContactName}-${String(contacts.length).padStart(4, "0")}`,
          { parse_mode: "HTML" }
        );

        cleanupFile(outputPath);
        cleanupFile(session.file);
      } catch (err) {
        console.error("Gagal mengganti nama:", err);
        bot.sendMessage(chatId, "Gagal mengganti nama kontak.");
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
