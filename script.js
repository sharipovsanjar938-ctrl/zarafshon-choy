
"use strict";

const $ = (id) => document.getElementById(id);

/* =========================
   MENYU
========================= */

const burger = $("burger");
const nav = $("nav");

function setMenu(open) {
  nav.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute(
    "aria-label",
    open ? "Menyuni yopish" : "Menyuni ochish"
  );
}

burger.addEventListener("click", () => {
  setMenu(!nav.classList.contains("open"));
});

nav.addEventListener("click", (e) => {
  if (e.target.closest("a")) {
    setMenu(false);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    setMenu(false);
    burger.focus();
  }
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".header")) {
    setMenu(false);
  }
});

window.matchMedia("(min-width: 761px)").addEventListener("change", () => {
  setMenu(false);
});


/* =========================
   SAVAT
========================= */

let cart = {};

try {
  cart = JSON.parse(localStorage.getItem("cart")) || {};
} catch {
  cart = {};
}

const total = () =>
  Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

function renderCart(announce) {
  $("cartCount").textContent = total();

  if (announce) {
    $("live").textContent = announce;
  }

  try {
    localStorage.setItem("cart", JSON.stringify(cart));
  } catch (error) {
    console.warn("Savatni saqlab bo'lmadi:", error);
  }
}

document.querySelectorAll(".add").forEach((btn) => {
  btn.addEventListener("click", () => {
    const name = btn.dataset.name;

    cart[name] = (cart[name] || 0) + 1;

    renderCart(`${name} savatga qo'shildi. Jami: ${total()}`);
  });
});

$("cart").addEventListener("click", () => {
  const items = Object.entries(cart)
    .map(([name, quantity]) => `${name} × ${quantity}`)
    .join(", ");

  if (items) {
    $("msg").value = "Buyurtma: " + items;
  }
});

renderCart();


/* =========================
   BUYURTMA FORMASI
========================= */

const form = $("form");
const statusEl = $("status");
const btn = $("submitBtn");

const fields = {
  name: $("name"),
  phone: $("phone")
};

function setError(field, message) {
  $(field.id + "Err").textContent = message;

  field.setAttribute(
    "aria-invalid",
    message ? "true" : "false"
  );
}

function validate() {
  const digits = fields.phone.value.replace(/\D/g, "");

  const nameOk = fields.name.value.trim().length >= 2;

  const phoneOk =
    digits.length === 9 ||
    (digits.length === 12 && digits.startsWith("998"));

  setError(
    fields.name,
    nameOk ? "" : "Ismingizni kiriting."
  );

  setError(
    fields.phone,
    phoneOk
      ? ""
      : "Raqam 9 yoki 12 xonali bo'lsin (+998 90 123 45 67)."
  );

  if (!nameOk) return fields.name;
  if (!phoneOk) return fields.phone;

  return null;
}

function say(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
}


/* =========================
   TELEGRAMGA BUYURTMA YUBORISH
========================= */

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  say("");

  const bad = validate();

  if (bad) {
    bad.focus();
    return;
  }

  const data = new FormData(form);

  // Spamdan himoya
  if (data.get("website")) {
    return;
  }

  const order = {
    name: fields.name.value.trim(),
    phone: fields.phone.value.trim(),
    message: $("msg").value.trim(),

    items: Object.entries(cart).map(([name, quantity]) => ({
      name,
      quantity
    }))
  };

  btn.disabled = true;
  btn.textContent = "Yuborilmoqda...";

  try {
    const response = await fetch("/api/order", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify(order)
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(
        result.error || "Buyurtma yuborilmadi"
      );
    }

    say(
      `Rahmat, ${order.name}! Buyurtmangiz yuborildi.`
    );

    form.reset();

    cart = {};
    renderCart();

  } catch (error) {
    console.error("Buyurtma xatosi:", error);

    say(
      "Xatolik: buyurtma yuborilmadi. Qayta urinib ko'ring.",
      true
    );

  } finally {
    btn.disabled = false;
    btn.textContent = "Yuborish";
  }
});


/* =========================
   XATOLARNI TOZALASH
========================= */

Object.values(fields).forEach((field) => {
  field.addEventListener("input", () => {
    setError(field, "");
  });
});


/* =========================
   YIL
========================= */

$("year").textContent = new Date().getFullYear();
