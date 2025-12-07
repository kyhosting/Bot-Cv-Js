import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/getcontent$/i, (msg) => {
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
      `<b>EKSTRAK KONTEN FILE</b>

Kirim file .vcf atau .txt untuk melihat isinya.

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
        const localPath = path.join(process.cwd(), `temp_${userId}_${Date.now()}${isVcf ? ".vcf" : ".txt"}`);

        fs.writeFileSync(localPath, buffer);

        const data = fs.readFileSync(localPath, "utf8");
        
        let preview = data.substring(0, 3000);
        if (data.length > 3000) {
          preview += "\n\n... (konten dipotong)";
        }

        await bot.sendMessage(
          chatId,
          `<b>Konten file ${fileName}:</b>\n\n<code>${escapeHtml(preview)}</code>`,
          { parse_mode: "HTML" }
        );

        if (data.length > 3000) {
          await bot.sendMessage(
            chatId,
            `File terlalu panjang untuk ditampilkan penuh. Total: ${data.length} karakter.`
          );
        }

        fs.unlinkSync(localPath);
      } catch (err) {
        console.error("Gagal membaca file:", err);
        bot.sendMessage(chatId, "Gagal membaca file.");
      }

      delete sessions[userId];
    }
  });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
