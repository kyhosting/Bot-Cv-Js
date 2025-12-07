import fs from "fs";
import path from "path";

function createVcfEntry(phone, name) {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${name}`,
    `TEL;TYPE=CELL:+${phone.replace(/\D/g, "")}`,
    "END:VCARD",
  ].join("\n");
}

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/generate$/i, (msg) => {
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
      `<b>GENERATE KONTAK OTOMATIS</b>

Masukkan prefix nomor telepon (contoh: 628123456).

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

      const prefix = text.replace(/\D/g, "");
      if (prefix.length < 5) {
        return bot.sendMessage(chatId, "Prefix minimal 5 digit!");
      }

      session.prefix = prefix;
      session.step = 2;
      bot.sendMessage(
        chatId,
        `<b>Masukkan angka awal:</b>

Contoh: Jika prefix 628123 dan angka awal 1000
Hasil: 6281231000, 6281231001, dst.`,
        { parse_mode: "HTML" }
      );
      return;
    }

    if (session.step === 2) {
      if (/^batal$/i.test(text)) {
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const start = parseInt(text);
      if (isNaN(start) || start < 0) {
        return bot.sendMessage(chatId, "Masukkan angka yang valid!");
      }

      session.start = start;
      session.step = 3;
      bot.sendMessage(chatId, "<b>Masukkan jumlah kontak yang ingin digenerate:</b>", {
        parse_mode: "HTML"
      });
      return;
    }

    if (session.step === 3) {
      if (/^batal$/i.test(text)) {
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const count = parseInt(text);
      if (isNaN(count) || count < 1 || count > 10000) {
        return bot.sendMessage(chatId, "Masukkan angka 1-10000!");
      }

      session.count = count;
      session.step = 4;
      bot.sendMessage(chatId, "<b>Masukkan nama kontak dasar:</b>\n\nContoh: Customer", {
        parse_mode: "HTML"
      });
      return;
    }

    if (session.step === 4) {
      if (/^batal$/i.test(text)) {
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const baseName = text.trim() || "Contact";

      try {
        const numbers = [];
        for (let i = 0; i < session.count; i++) {
          numbers.push(session.prefix + (session.start + i));
        }

        const vcfData = numbers
          .map((num, i) => createVcfEntry(num, `${baseName}-${String(i + 1).padStart(4, "0")}`))
          .join("\n");

        const outputPath = path.join(process.cwd(), `generated_${Date.now()}.vcf`);
        fs.writeFileSync(outputPath, vcfData);

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>Kontak berhasil digenerate!</b>

Total: ${session.count} kontak
Range: ${session.prefix}${session.start} - ${session.prefix}${session.start + session.count - 1}`,
          { parse_mode: "HTML" }
        );

        fs.unlinkSync(outputPath);
      } catch (err) {
        console.error("Gagal generate:", err);
        bot.sendMessage(chatId, "Gagal generate kontak.");
      }

      delete sessions[userId];
    }
  });
}
