import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/(manual|msgtotxt)$/i, (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const role = bot.getRole(userId);

    if (!["owner", "admin", "vip"].includes(role)) {
      return bot.sendMessage(
        chatId,
        "Kamu tidak punya akses untuk menggunakan fitur ini.\n\nHubungi @oktodev untuk upgrade ke VIP.",
        { parse_mode: "HTML" }
      );
    }

    sessions[userId] = { step: 1 };
    bot.sendMessage(
      chatId,
      `<b>INPUT KONTAK MANUAL</b>

Masukkan teks atau nomor yang ingin diubah menjadi file .txt

Ketik <code>batal</code> untuk membatalkan.`,
      { parse_mode: "HTML" }
    );
  });

  bot.on("message", (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text?.trim();

    if (!sessions[userId]) return;

    const session = sessions[userId];

    if (session.step === 1) {
      if (/^batal$/i.test(text)) {
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      session.content = text;
      session.step = 2;
      return bot.sendMessage(
        chatId,
        `<b>Masukkan nama file baru</b> (tanpa .txt)

Ketik <code>batal</code> untuk membatalkan.`,
        { parse_mode: "HTML" }
      );
    }

    if (session.step === 2) {
      if (/^batal$/i.test(text)) {
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const filename = text.replace(/[^a-zA-Z0-9-_]/g, "_") + ".txt";
      const filepath = path.join(process.cwd(), filename);

      try {
        fs.writeFileSync(filepath, session.content);

        bot
          .sendDocument(chatId, filepath, {}, { filename })
          .then(() => {
            bot.sendMessage(
              chatId,
              `<b>Selesai!</b>

Pesan berhasil diubah menjadi file TXT.
Nama file: <code>${filename}</code>`,
              { parse_mode: "HTML" }
            );
            fs.unlinkSync(filepath);
          })
          .catch((err) => {
            console.error("Gagal kirim file:", err);
            bot.sendMessage(chatId, "Terjadi kesalahan saat mengirim file.");
            try {
              fs.unlinkSync(filepath);
            } catch {}
          });
      } catch (err) {
        console.error("Gagal membuat file:", err);
        bot.sendMessage(chatId, "Gagal membuat file TXT.");
      }

      delete sessions[userId];
    }
  });
}
