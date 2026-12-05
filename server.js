
const express = require("express");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

const token = process.env.BOT_TOKEN && process.env.BOT_TOKEN.trim();
const chatId = process.env.CHAT_ID && process.env.CHAT_ID.trim();

if (!token || !chatId) {
  const missing = [
    !token && "BOT_TOKEN",
    !chatId && "CHAT_ID"
  ].filter(Boolean);

  console.error(
    `Konfiguratsiya xatosi: ${missing.join(", ")} .env faylida topilmadi.`
  );
  process.exit(1);
}

if (typeof fetch !== "function") {
  console.error("Node.js 18 yoki undan yangi versiyasi kerak (fetch mavjud emas).");
  process.exit(1);
}

async function sendTelegramMessage(message) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response;

  try {
    response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        }),
        signal: controller.signal
      }
    );
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Telegram API javobi 15 soniyada kelmadi (timeout).");
    }

    const code = error.cause && error.cause.code;
    throw new Error(
      `Telegram API bilan aloqa o'rnatilmadi${code ? ` (${code})` : ""}.`
    );
  } finally {
    clearTimeout(timeout);
  }

  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw new Error(
      `Telegram API JSON javob bermadi (HTTP ${response.status}).`
    );
  }

  if (!response.ok || !result.ok) {
    const description =
      typeof result.description === "string"
        ? result.description
        : "Noma'lum Telegram API xatosi";

    throw new Error(
      `Telegram API so'rovni rad etdi (HTTP ${response.status}): ${description}`
    );
  }

  return result;
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/api/order", async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const { name, phone, message, items, website } = body;

  if (website) {
    return res.json({ ok: true });
  }

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    typeof phone !== "string" ||
    !phone.trim()
  ) {
    return res.status(400).json({
      ok: false,
      error: "Ism va telefon raqamini to'g'ri kiriting."
    });
  }

  try {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanMessage = typeof message === "string" ? message.trim() : "";
    const validItems = Array.isArray(items)
      ? items.filter(
          (item) =>
            item &&
            typeof item.name === "string" &&
            item.name.trim() &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        )
      : [];

    const products =
      validItems.length > 0
        ? validItems
            .map(item => `• ${item.name} × ${item.quantity}`)
            .join("\n")
        : (cleanMessage || "Ko'rsatilmagan");

    const telegramMessage =
      `🛍 YANGI BUYURTMA\n\n` +
      `👤 Ism: ${cleanName}\n` +
      `📞 Telefon: ${cleanPhone}\n\n` +
      `📦 Buyurtma:\n${products}\n\n` +
      `💬 Izoh: ${cleanMessage || "Yo'q"}`;

    await sendTelegramMessage(telegramMessage);

    return res.json({ ok: true });
  } catch (error) {
    console.error("[order] Telegramga buyurtma yuborilmadi:", error.message);

    return res.status(500).json({
      ok: false,
      error: "Telegramga yuborilmadi. Iltimos, qayta urinib ko'ring."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Zarafshon Drinks serveri ${PORT} portda ishga tushdi.`);
  console.log("Telegram buyurtma konfiguratsiyasi: BOT_TOKEN va CHAT_ID mavjud.");
});
