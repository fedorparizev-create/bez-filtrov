const TELEGRAM_API = "https://api.telegram.org";

function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(500).json({ error: "Сервис заявок пока не настроен." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  // Quietly accept bot submissions without forwarding them.
  if (body.website) return res.status(200).json({ ok: true });

  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  const email = String(body.email || "").trim();
  const consent = body.consent === "yes" || body.consent === true;

  if (!name || !phone || !email || !consent) {
    return res.status(400).json({ error: "Заполните все поля и подтвердите согласие." });
  }
  if (name.length > 100 || phone.length > 40 || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Проверьте правильность введённых данных." });
  }

  const message =
    "<b>Новая заявка — «Без фильтров»</b>\n" +
    "<b>Имя:</b> " + escapeHtml(name) + "\n" +
    "<b>Телефон:</b> " + escapeHtml(phone) + "\n" +
    "<b>Email:</b> " + escapeHtml(email) + "\n" +
    "<b>Согласие на обработку данных:</b> да";

  try {
    const telegramResponse = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const result = await telegramResponse.json();
   if (!telegramResponse.ok || !result.ok) {
  console.error("Telegram API error:", telegramResponse.status, result);
  return res.status(502).json({
    error: "Не удалось передать заявку в Telegram.",
    details: result.description || "Неизвестная ошибка Telegram"
  });
}
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ error: "Ошибка связи с Telegram. Попробуйте позже." });
  }
}
