import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/(to_txt|vcftotxt)$/i, (msg) => {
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
      `<b>KONVERSI VCF KE TXT</b>

Kirim file .vcf yang ingin kamu ubah menjadi TXT.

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

      const fileId = msg.document.file_id;
      const file = await bot.getFile(fileId);
      const filePath = `https://api.telegram.org/file/bot${bot.token}/${file.file_path}`;
      const res = await fetch(filePath);
      const buffer = await res.arrayBuffer();
      const localPath = path.join(process.cwd(), `temp_${userId}_${Date.now()}.vcf`);
      fs.writeFileSync(localPath, Buffer.from(buffer));

      session.file = localPath;
      session.originalName = msg.document.file_name.replace(".vcf", "");
      session.step = 2;

      return bot.sendMessage(
        chatId,
        `<b>Masukkan nama file baru</b> (tanpa .txt)

Ketik <code>skip</code> untuk gunakan nama: <code>${session.originalName}</code>`,
        { parse_mode: "HTML" }
      );
    }

    if (session.step === 2) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const outputName = /^skip$/i.test(text)
        ? session.originalName
        : text.trim().replace(/[^a-zA-Z0-9-_]/g, "_");

      try {
        const content = fs.readFileSync(session.file, "utf8");
        const matches = content.match(/TEL;[^:]*:(\+?\d+)/g) || [];
        const numbers = matches.map((m) => m.replace(/.*:/, ""));

        if (numbers.length === 0) {
          cleanupFile(session.file);
          delete sessions[userId];
          return bot.sendMessage(chatId, "Tidak ditemukan nomor telepon di file!");
        }

        const outputFile = `${outputName}.txt`;
        const outputPath = path.join(process.cwd(), outputFile);
        fs.writeFileSync(outputPath, numbers.join("\n"));

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>File TXT berhasil dibuat!</b>

Nama file: <code>${outputFile}</code>
Total nomor: ${numbers.length}`,
          { parse_mode: "HTML" }
        );

        cleanupFile(outputPath);
        cleanupFile(session.file);
      } catch (err) {
        console.error("Gagal convert:", err);
        bot.sendMessage(chatId, "Terjadi kesalahan saat konversi file.");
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
