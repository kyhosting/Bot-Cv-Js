export default function (bot, db, saveDB) {
  bot.onText(/^\/setrole (\d+) (\w+) (\w+)$/, (msg, match) => {
    const executorId = msg.from.id;
    const targetId = parseInt(match[1]);
    const role = match[2].toLowerCase();
    const duration = match[3].toLowerCase();

    if (bot.getRole(executorId) !== "owner") {
      return bot.sendMessage(msg.chat.id, "❌ Hanya owner yang bisa mengubah role.");
    }

    if (!["admin", "vip", "user"].includes(role)) {
      return bot.sendMessage(msg.chat.id, "❌ Role tidak valid. Gunakan: admin, vip, user.");
    }

    if (!db.users[targetId]) {
      return bot.sendMessage(
        msg.chat.id,
        `❌ User dengan ID ${targetId} belum terdaftar di database.`
      );
    }

    let expire = 0;
    let expireText = "permanen";
    if (duration !== "0") {
      const num = parseInt(duration.slice(0, -1));
      const unit = duration.slice(-1);

      const now = Date.now();
      switch (unit) {
        case "j":
          expire = now + num * 60 * 60 * 1000;
          expireText = `${num} jam`;
          break;
        case "h":
          expire = now + num * 24 * 60 * 60 * 1000;
          expireText = `${num} hari`;
          break;
        case "m":
          expire = now + num * 30 * 24 * 60 * 60 * 1000;
          expireText = `${num} bulan`;
          break;
        case "y":
          expire = now + num * 365 * 24 * 60 * 60 * 1000;
          expireText = `${num} tahun`;
          break;
        default:
          return bot.sendMessage(msg.chat.id, "❌ Format durasi tidak valid.");
      }
    }

    db.users[targetId].role = role;
    db.users[targetId].role_expire = expire;
    saveDB();

    bot.sendMessage(
      msg.chat.id,
      `✅ Role user *${targetId}* diubah menjadi *${role}* (expire: ${expireText})`,
      { parse_mode: "Markdown" }
    );

    bot.sendMessage(
      targetId,
      `🎉 Hai ${db.users[targetId].first_name || ""}!\nKamu mendapatkan role *${role}* selama ${expireText}.`,
      { parse_mode: "Markdown" }
    ).catch(() => {
      console.log(`⚠️ Tidak bisa mengirim notifikasi ke user ID ${targetId}`);
    });

    const executor = msg.from;
    console.log(`⚙️ ${executor.first_name} (${executor.id}) mengubah role ${targetId} → ${role} (expire: ${expireText})`);
  });
}
