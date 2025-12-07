export default function (bot, db, saveDB) {
  bot.onText(/^\/setting$/i, (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const role = bot.getRole(userId);
    const user = db.users[userId];

    if (!user) {
      return bot.sendMessage(chatId, "Kamu belum terdaftar. Ketik /start dulu.");
    }

    let expireText = "Tidak ada";
    if (user.role_expire && user.role_expire !== 0) {
      const expireDate = new Date(user.role_expire);
      expireText = expireDate.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    }

    const settingText = `
<b>Pengaturan Akun</b>

<b>ID:</b> <code>${userId}</code>
<b>Nama:</b> ${user.first_name || "-"} ${user.last_name || ""}
<b>Username:</b> @${user.username || "-"}
<b>Role:</b> <code>${role}</code>
<b>Expire:</b> ${expireText}

Untuk upgrade role, hubungi @oktodev
    `.trim();

    bot.sendMessage(chatId, settingText, { parse_mode: "HTML" });
  });
}
