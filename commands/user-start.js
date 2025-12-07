export default function (bot, db, saveDB) {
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

    bot.sendMessage(
      msg.chat.id,
      `Halo ${msg.from.first_name}!\nKamu terdaftar sebagai *${role}*`,
      { parse_mode: "Markdown" }
    );

    console.log(`🔹 /start digunakan oleh: ${msg.from.first_name} (@${msg.from.username || "tidak ada username"}), ID: ${userId}`);
  });
}
