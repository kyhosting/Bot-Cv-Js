export default function (bot, db) {
  bot.onText(/^\/(status|stats)$/i, async (msg) => {
    const chatId = msg.chat.id;

    try {
      const botInfo = await bot.getMe();
      const uptime = process.uptime();

      const formatTime = (seconds) => {
        const d = Math.floor(seconds / (3600 * 24));
        const h = Math.floor((seconds % (3600 * 24)) / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        return `${d}d ${h}h ${m}m ${s}s`;
      };

      const totalUsers = Object.keys(db.users).length;
      const memoryUsage = process.memoryUsage().rss / 1024 / 1024;

      const roleCount = {
        owner: 0,
        admin: 0,
        vip: 0,
        user: 0
      };

      for (const userId in db.users) {
        const role = bot.getRole(parseInt(userId));
        roleCount[role] = (roleCount[role] || 0) + 1;
      }

      const message = `
<b>Status Bot</b>

<b>Bot:</b> ${botInfo.first_name}
<b>Uptime:</b> ${formatTime(uptime)}
<b>Total User:</b> ${totalUsers}
<b>RAM:</b> ${memoryUsage.toFixed(2)} MB

<b>Distribusi Role:</b>
- Owner: ${roleCount.owner}
- Admin: ${roleCount.admin}
- VIP: ${roleCount.vip}
- User: ${roleCount.user}

<b>Server Time:</b> ${new Date().toLocaleString("id-ID")}
      `.trim();

      bot.sendMessage(chatId, message, { parse_mode: "HTML" });
    } catch (err) {
      console.error("Error getting status:", err);
      bot.sendMessage(chatId, "Gagal mendapatkan status bot.");
    }
  });
}
