import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/(split|splitfile|bagivcf|potongvcf|bagilanjutan|potonglanjutan)$/i, (msg) => {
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

    sessions[userId] = {
      step: 1,
      splitCounter: 1,
      fileCounter: 1,
      isFirstFile: true
    };

    bot.sendMessage(
      chatId,
      `<b>SPLIT FILE VCF</b>

Kirim file .vcf yang ingin kamu pecah.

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
        const buffer = await res.arrayBuffer();
        const localPath = path.join(process.cwd(), `temp_${userId}_${Date.now()}.vcf`);
        fs.writeFileSync(localPath, Buffer.from(buffer));

        session.file = localPath;
        session.originalName = msg.document.file_name.replace(".vcf", "");
        session.step = 2;

        bot.sendMessage(
          chatId,
          `<b>Masukkan nama file output</b> (tanpa .vcf)
          
Ketik <code>skip</code> untuk pakai nama: <code>${session.originalName}</code>`,
          { parse_mode: "HTML" }
        );
      } catch (err) {
        console.error("Error downloading file:", err);
        bot.sendMessage(chatId, "Gagal mengunduh file. Coba lagi.");
      }
      return;
    }

    if (session.step === 2) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      session.newFileName = /^skip$/i.test(text) || !text
        ? session.originalName
        : text.trim().replace(/[^a-zA-Z0-9-_]/g, "_");

      if (session.isFirstFile) {
        session.step = 3;
        bot.sendMessage(chatId, "<b>Masukkan angka awal penomoran kontak:</b>\n\nContoh: 1", {
          parse_mode: "HTML"
        });
      } else {
        session.step = 5;
        bot.sendMessage(chatId, "<b>Masukkan jumlah kontak per file:</b>\n\nContoh: 100", {
          parse_mode: "HTML"
        });
      }
      return;
    }

    if (session.step === 3) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const num = parseInt(text);
      if (isNaN(num) || num < 1) {
        return bot.sendMessage(chatId, "Masukkan angka yang valid (minimal 1).");
      }

      session.splitCounter = num;
      session.step = 4;
      bot.sendMessage(chatId, "<b>Masukkan angka awal nama file:</b>\n\nContoh: 1", {
        parse_mode: "HTML"
      });
      return;
    }

    if (session.step === 4) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const num = parseInt(text);
      if (isNaN(num) || num < 1) {
        return bot.sendMessage(chatId, "Masukkan angka yang valid (minimal 1).");
      }

      session.fileCounter = num;
      session.step = 5;
      bot.sendMessage(chatId, "<b>Masukkan jumlah kontak per file:</b>\n\nContoh: 100", {
        parse_mode: "HTML"
      });
      return;
    }

    if (session.step === 5) {
      if (/^batal$/i.test(text)) {
        cleanupFile(session.file);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const perFile = parseInt(text);
      if (isNaN(perFile) || perFile < 1) {
        return bot.sendMessage(chatId, "Masukkan angka yang valid (minimal 1).");
      }

      try {
        const hasil = splitVcfFile(
          session.file,
          session.newFileName,
          perFile,
          session.splitCounter,
          session.fileCounter
        );

        for (const f of hasil.files) {
          await bot.sendDocument(chatId, f);
          cleanupFile(f);
        }

        cleanupFile(session.file);

        session.splitCounter = hasil.nextContactIndex;
        session.fileCounter = hasil.nextFileIndex;
        session.isFirstFile = false;

        session.step = 6;
        bot.sendMessage(
          chatId,
          `<b>Selesai memecah file!</b>

Total file: ${hasil.files.length}
Kontak terakhir: ${hasil.nextContactIndex - 1}

Ketik <code>lanjut</code> untuk proses file berikutnya
Ketik <code>selesai</code> untuk mengakhiri`,
          { parse_mode: "HTML" }
        );
      } catch (err) {
        console.error("Error splitting file:", err);
        bot.sendMessage(chatId, "Terjadi kesalahan saat memecah file.");
        cleanupFile(session.file);
        delete sessions[userId];
      }
      return;
    }

    if (session.step === 6) {
      if (/^lanjut$/i.test(text)) {
        session.step = 1;
        bot.sendMessage(
          chatId,
          `<b>Kirim file VCF berikutnya.</b>

Penomoran akan dilanjutkan dari kontak ke-${session.splitCounter}
File akan dimulai dari nomor ${session.fileCounter}

Ketik <code>batal</code> untuk membatalkan.`,
          { parse_mode: "HTML" }
        );
        return;
      }

      delete sessions[userId];
      return bot.sendMessage(chatId, "Semua proses selesai.");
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

function readVcf(filePath) {
  const data = fs.readFileSync(filePath, "utf8");
  return data
    .split(/END:VCARD\s*/i)
    .filter(Boolean)
    .map((x) => x.trim() + "\nEND:VCARD");
}

function extractBaseName(name) {
  return name.replace(/[-_\s]*\d+$/, "");
}

function splitVcfFile(filePath, baseName, perFile, startContactIndex, startFileIndex) {
  const contacts = readVcf(filePath);
  const total = contacts.length;
  const files = [];
  let nextContactIndex = startContactIndex;
  let nextFileIndex = startFileIndex;

  for (let i = 0; i < total; i += perFile) {
    const chunk = contacts.slice(i, i + perFile).map((c) => {
      const match = c.match(/FN:(.*)/i);
      if (!match) return c;

      const namaAsli = match[1].trim();
      const namaDasar = extractBaseName(namaAsli);
      const namaBaru = `${namaDasar}-${nextContactIndex}`;

      const updated = c.replace(/FN:(.*)/i, `FN:${namaBaru}`);
      nextContactIndex++;
      return updated;
    });

    const fileName = `${baseName}-${nextFileIndex}.vcf`;
    const outputPath = path.join(process.cwd(), fileName);
    fs.writeFileSync(outputPath, chunk.join("\n"));
    files.push(outputPath);

    nextFileIndex++;
  }

  return { files, nextContactIndex, nextFileIndex };
}
