import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/(merge|gabungfile|gabungvcf|gabungtxt)$/i, (msg) => {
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

    sessions[userId] = { step: 1, files: [], fileType: null };

    bot.sendMessage(
      chatId,
      `<b>MERGE FILE</b>

Kirim file yang ingin kamu gabungkan (.vcf atau .txt)

<b>Catatan:</b>
- Semua file harus tipe yang sama (semua VCF atau semua TXT)
- Minimal 2 file untuk digabung

Ketik <code>done</code> setelah semua file dikirim.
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
        cleanupFiles(session.files);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      if (/^done$/i.test(text)) {
        if (session.files.length < 2) {
          return bot.sendMessage(chatId, "Minimal 2 file untuk digabung!");
        }
        session.step = 2;
        return bot.sendMessage(
          chatId,
          `<b>Masukkan nama file output</b> (tanpa ekstensi)

File akan disimpan sebagai: <code>namafile.${session.fileType}</code>`,
          { parse_mode: "HTML" }
        );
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

      const currentType = isVcf ? "vcf" : "txt";

      if (session.fileType && session.fileType !== currentType) {
        return bot.sendMessage(
          chatId,
          `Tipe file tidak cocok! Kamu sudah mengirim file .${session.fileType}, kirim file .${session.fileType} lagi.`
        );
      }

      session.fileType = currentType;

      try {
        const fileId = msg.document.file_id;
        const file = await bot.getFile(fileId);
        const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${file.file_path}`;
        const res = await fetch(fileUrl);
        const buffer = await res.arrayBuffer();
        const localPath = path.join(process.cwd(), `merge_${userId}_${Date.now()}_${session.files.length}.${currentType}`);
        fs.writeFileSync(localPath, Buffer.from(buffer));

        session.files.push(localPath);
        return bot.sendMessage(
          chatId,
          `File <b>${fileName}</b> ditambahkan. (Total: ${session.files.length} file)`,
          { parse_mode: "HTML" }
        );
      } catch (err) {
        console.error("Error downloading file:", err);
        return bot.sendMessage(chatId, "Gagal mengunduh file. Coba kirim ulang.");
      }
    }

    if (session.step === 2) {
      if (/^batal$/i.test(text)) {
        cleanupFiles(session.files);
        delete sessions[userId];
        return bot.sendMessage(chatId, "Proses dibatalkan.");
      }

      const outputName = text.trim().replace(/[^a-zA-Z0-9-_]/g, "_") || "gabungan";
      const outputFile = path.join(process.cwd(), `${outputName}.${session.fileType}`);

      try {
        if (session.fileType === "vcf") {
          mergeVcfFiles(session.files, outputFile);
        } else {
          mergeTxtFiles(session.files, outputFile);
        }

        await bot.sendDocument(chatId, outputFile);
        bot.sendMessage(
          chatId,
          `<b>Berhasil digabung!</b>

Total file: ${session.files.length}
Output: <code>${outputName}.${session.fileType}</code>`,
          { parse_mode: "HTML" }
        );

        cleanupFile(outputFile);
      } catch (err) {
        console.error("Error merging files:", err);
        bot.sendMessage(chatId, "Gagal menggabungkan file!");
      }

      cleanupFiles(session.files);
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

function cleanupFiles(files) {
  for (const f of files) {
    cleanupFile(f);
  }
}

function readVcf(filePath) {
  const data = fs.readFileSync(filePath, "utf8");
  return data
    .split(/END:VCARD\s*/i)
    .filter(Boolean)
    .map((x) => x.trim() + "\nEND:VCARD");
}

function mergeVcfFiles(inputFiles, outputFile) {
  let allContacts = [];
  for (const file of inputFiles) {
    const contacts = readVcf(file);
    allContacts = allContacts.concat(contacts);
  }
  fs.writeFileSync(outputFile, allContacts.join("\n"));
}

function mergeTxtFiles(inputFiles, outputFile) {
  let result = "";
  for (const file of inputFiles) {
    result += fs.readFileSync(file, "utf8") + "\n";
  }
  fs.writeFileSync(outputFile, result.trim());
}
