
require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

const token = process.env.BOT_TOKEN;
const chatId = process.env.CHAT_ID;

if (!token || !chatId) {
  console.error("BOT_TOKEN yoki CHAT_ID topilmadi!");
  process.exit(1);
}

// Telegramga xabar yuborish
async function sendTelegramMessage(message) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message
      })
    }
  );

  const result = await response.json();

  if (!result.ok) {
    throw new Error(result.description);
  }

  return result;
}

// Asosiy sayt sahifasi
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Buyurtmalarni qabul qilish
app.post("/api/order", async (req, res) => {
  try {
    const { name, phone, message, items, website } = req.body;

    // Spamdan himoya
    if (website) {
      return res.json({ ok: true });
    }

    if (!name || !phone) {
      return res.status(400).json({
        ok: false,
        error: "Ism va telefon raqami kerak"
      });
    }

    const products =
      Array.isArray(items) && items.length > 0
        ? items
            .map(item => `• ${item.name} × ${item.quantity}`)
            .join("\n")
        : (message || "Ko'rsatilmagan");

    const telegramMessage =
      `🛍 YANGI BUYURTMA\n\n` +
      `👤 Ism: ${name}\n` +
      `📞 Telefon: ${phone}\n\n` +
      `📦 Buyurtma:\n${products}\n\n` +
      `💬 Izoh: ${message || "Yo'q"}`;

    await sendTelegramMessage(telegramMessage);

    return res.json({ ok: true });

  } catch (error) {
    console.error("Buyurtma xatosi:", error);

    return res.status(500).json({
      ok: false,
      error: "Buyurtmani yuborib bo'lmadi"
    });
  }
});

// Serverni ishga tushirish
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Zarafshon Choy serveri ${PORT} portda ishga tushdi!`);
});
