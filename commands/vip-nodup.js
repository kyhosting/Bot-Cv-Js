import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/nodup$/i, (msg) => {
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
      `<b>HAPUS DUPLIKAT</b>

Kirim file .vcf atau .txt untuk menghapus kontak/nomor duplikat.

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
        let originalCount, uniqueCount, outputData;

        if (isVcf) {
          const contacts = data
            .split(/END:VCARD\s*/i)
            .filter(Boolean)
            .map((x) => x.trim() + "\nEND:VCARD");

          originalCount = contacts.length;

          const seen = new Set();
          const uniqueContacts = contacts.filter((c) => {
            const telMatch = c.match(/TEL[^:]*:(\+?\d+)/i);
            if (!telMatch) return true;
            const phone = telMatch[1].replace(/\D/g, "");
            if (seen.has(phone)) return false;
            seen.add(phone);
            return true;
          });

          uniqueCount = uniqueContacts.length;
          outputData = uniqueContacts.join("\n");
        } else {
          const lines = data.split(/\r?\n/).filter(Boolean);
          originalCount = lines.length;
          const uniqueLines = [...new Set(lines)];
          uniqueCount = uniqueLines.length;
          outputData = uniqueLines.join("\n");
        }

        const duplicates = originalCount - uniqueCount;
        const ext = isVcf ? ".vcf" : ".txt";
        const outputPath = path.join(process.cwd(), `nodup_${Date.now()}${ext}`);
        fs.writeFileSync(outputPath, outputData);

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>Duplikat berhasil dihapus!</b>

Sebelum: ${originalCount} ${isVcf ? "kontak" : "baris"}
Sesudah: ${uniqueCount} ${isVcf ? "kontak" : "baris"}
Duplikat dihapus: ${duplicates}`,
          { parse_mode: "HTML" }
        );

        fs.unlinkSync(outputPath);
        fs.unlinkSync(localPath);
      } catch (err) {
        console.error("Gagal menghapus duplikat:", err);
        bot.sendMessage(chatId, "Gagal memproses file.");
      }

      delete sessions[userId];
    }
  });
}
