import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/renamefile$/i, (msg) => {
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
      `<b>GANTI NAMA FILE</b>

Kirim file yang ingin kamu ganti namanya (.vcf atau .txt)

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

      if (!msg.document) {
        return bot.sendMessage(chatId, "Kirim file .vcf atau .txt!");
      }

      const fileName = msg.document.file_name;
      const isVcf = fileName.endsWith(".vcf");
      const isTxt = fileName.endsWith(".txt");

      if (!isVcf && !isTxt) {
        return bot.sendMessage(chatId, "Hanya file .vcf atau .txt yang didukung!");
      }

      try {
        const fileId = msg.document.file_id;
        const file = await bot.getFile(fileId);
        const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${file.file_path}`;
        const res = await fetch(fileUrl);
        const buffer = Buffer.from(await res.arrayBuffer());
        const ext = isVcf ? ".vcf" : ".txt";
        const localPath = path.join(process.cwd(), `temp_${userId}_${Date.now()}${ext}`);

        fs.writeFileSync(localPath, buffer);
        session.file = localPath;
        session.ext = ext;
        session.step = 2;

        bot.sendMessage(
          chatId,
          `<b>Masukkan nama file baru</b> (tanpa ekstensi)

Nama lama: ${fileName}`,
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

      const newName = text.trim().replace(/[^a-zA-Z0-9-_]/g, "_");
      if (!newName) {
        return bot.sendMessage(chatId, "Nama file tidak boleh kosong!");
      }

      try {
        const data = fs.readFileSync(session.file);
        const outputPath = path.join(process.cwd(), `${newName}${session.ext}`);
        fs.writeFileSync(outputPath, data);

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>File berhasil diganti namanya!</b>

Nama baru: <code>${newName}${session.ext}</code>`,
          { parse_mode: "HTML" }
        );

        cleanupFile(outputPath);
        cleanupFile(session.file);
      } catch (err) {
        console.error("Gagal mengganti nama:", err);
        bot.sendMessage(chatId, "Gagal mengganti nama file.");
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
