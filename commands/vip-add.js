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

  bot.onText(/^\/add$/i, (msg) => {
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
      `<b>TAMBAH KONTAK KE FILE</b>

Kirim file .vcf yang ingin kamu tambahkan kontaknya.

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
          `<b>Masukkan nomor yang ingin ditambahkan:</b>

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

      const numbers = text.split(/\s+/).filter(n => /^\+?\d+$/.test(n.replace(/\D/g, "")));
      if (numbers.length === 0) {
        return bot.sendMessage(chatId, "Tidak ada nomor valid yang ditemukan!");
      }

      session.numbers = numbers;
      session.step = 3;
      bot.sendMessage(
        chatId,
        `<b>Masukkan nama kontak untuk nomor baru:</b>

Contoh: Customer`,
        { parse_mode: "HTML" }
      );
      return;
    }

    if (session.step === 3) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const baseName = text.trim() || "Contact";

      try {
        const existingData = fs.readFileSync(session.file, "utf8");
        const existingContacts = existingData
          .split(/END:VCARD\s*/i)
          .filter(Boolean)
          .map((x) => x.trim() + "\nEND:VCARD");

        const startIndex = existingContacts.length + 1;
        const newContacts = session.numbers.map((num, i) => 
          createVcfEntry(num, `${baseName}-${String(startIndex + i).padStart(4, "0")}`)
        );

        const allContacts = [...existingContacts, ...newContacts];
        const outputPath = path.join(process.cwd(), `${session.originalName}_added.vcf`);
        fs.writeFileSync(outputPath, allContacts.join("\n"));

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>Kontak berhasil ditambahkan!</b>

Kontak lama: ${existingContacts.length}
Kontak baru: ${newContacts.length}
Total: ${allContacts.length}`,
          { parse_mode: "HTML" }
        );

        cleanupFile(outputPath);
        cleanupFile(session.file);
      } catch (err) {
        console.error("Gagal menambah kontak:", err);
        bot.sendMessage(chatId, "Gagal menambah kontak.");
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
