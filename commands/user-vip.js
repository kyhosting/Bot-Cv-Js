export default function (bot) {
  bot.onText(/^\/vip$/i, (msg) => {
    const chatId = msg.chat.id;
    const role = bot.getRole(msg.from.id);

    const vipText = `
<b>Upgrade ke VIP</b>

<b>Keuntungan VIP:</b>
- Akses semua fitur konversi file
- Split dan merge file tanpa batas
- Generate kontak otomatis
- Hapus duplikat kontak
- Dan masih banyak lagi!

<b>Role kamu saat ini:</b> <code>${role}</code>

<b>Untuk upgrade, hubungi:</b>
@oktodev

<b>Metode pembayaran:</b>
- Transfer Bank
- E-Wallet (OVO, GoPay, Dana)
- Pulsa
    `.trim();

    bot.sendMessage(chatId, vipText, { parse_mode: "HTML" });
  });
}
