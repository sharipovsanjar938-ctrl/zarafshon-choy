require("dotenv").config();

const express = require("express");

const app = express();
app.use(express.json());

const token = process.env.BOT_TOKEN;
const chatId = process.env.CHAT_ID;

if (!token || !chatId) {
  console.error("BOT_TOKEN yoki CHAT_ID topilmadi!");
  process.exit(1);
}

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

app.get("/", (req, res) => {
  res.send("Zarafshon Choy serveri ishlayapti!");
});

app.listen(process.env.PORT || 3000, "0.0.0.0", async () => {
  console.log("Server http://localhost:3000 da ishga tushdi");

  try {
    await sendTelegramMessage(
      "🎉 Zarafshon Choy botiga ulanish muvaffaqiyatli!"
    );

    console.log("Telegram xabari yuborildi!");
  } catch (error) {
    console.log("Telegram xatosi:", error);
  }
});