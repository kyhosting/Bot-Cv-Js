export default function (bot, db, saveDB) {
  const mainKeyboard = {
    reply_markup: {
      keyboard: [
        ["/to_vcf", "/to_txt", "/admin", "/manual"],
        ["/add", "/delete", "/renamectc", "/renamefile"],
        ["/merge", "/split", "/count", "/nodup"],
        ["/getname", "/generate", "/getcontent", "/setting"],
        ["/status", "/vip", "/help"]
      ],
      resize_keyboard: true,
      one_time_keyboard: false
    },
    parse_mode: "HTML"
  };

  bot.onText(/^\/start$/, (msg) => {
    const userId = msg.from.id;

    if (!db.users[userId]) {
      db.users[userId] = {
        id: userId,
        username: msg.from.username || "",
        first_name: msg.from.first_name || "",
        last_name: msg.from.last_name || "",
        role: "user"
      };
      saveDB();
    }

    const role = bot.getRole(userId);

    const welcomeMsg = `
<b>Selamat datang, ${msg.from.first_name}!</b>

Kamu terdaftar sebagai: <code>${role}</code>

<b>Gunakan menu keyboard di bawah untuk mengakses fitur bot.</b>

Ketik /help untuk melihat daftar perintah lengkap.
    `.trim();

    bot.sendMessage(msg.chat.id, welcomeMsg, mainKeyboard);

    console.log(`/start digunakan oleh: ${msg.from.first_name} (@${msg.from.username || "tidak ada username"}), ID: ${userId}`);
  });

  bot.onText(/^\/menu$/, (msg) => {
    bot.sendMessage(
      msg.chat.id,
      "<b>Menu Keyboard</b>\n\nGunakan tombol di bawah untuk akses cepat ke fitur bot.",
      mainKeyboard
    );
  });
}
