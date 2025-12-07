import fs from "fs";
import path from "path";

export default function (bot) {
  const sessions = {};

  bot.onText(/^\/getname$/i, (msg) => {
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
      `<b>EKSTRAK NAMA KONTAK</b>

Kirim file .vcf untuk mengekstrak semua nama kontak.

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

        const data = fs.readFileSync(localPath, "utf8");
        const contacts = data
          .split(/END:VCARD\s*/i)
          .filter(Boolean);

        const namaKontak = contacts
          .map((c) => {
            const match = c.match(/FN:(.*)/i);
            return match ? match[1].trim() : null;
          })
          .filter(Boolean);

        if (namaKontak.length === 0) {
          fs.unlinkSync(localPath);
          delete sessions[userId];
          return bot.sendMessage(chatId, "Tidak ditemukan nama kontak di file ini.");
        }

        const outputPath = path.join(process.cwd(), `nama_kontak_${Date.now()}.txt`);
        fs.writeFileSync(outputPath, namaKontak.join("\n"));

        await bot.sendDocument(chatId, outputPath);
        await bot.sendMessage(
          chatId,
          `<b>Nama kontak berhasil diekstrak!</b>

Total: ${namaKontak.length} nama`,
          { parse_mode: "HTML" }
        );

        fs.unlinkSync(outputPath);
        fs.unlinkSync(localPath);
        delete sessions[userId];
      } catch (err) {
        console.error("Gagal memproses VCF:", err);
        bot.sendMessage(chatId, "Gagal membaca file .vcf, pastikan formatnya benar.");
        delete sessions[userId];
      }
    }
  });
}
