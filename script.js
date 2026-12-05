
"use strict";

const $ = (id) => document.getElementById(id);

/* =========================
   MENYU
========================= */

const burger = $("burger");
const nav = $("nav");

function setMenu(open) {
  if (!burger || !nav) return;

  nav.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute(
    "aria-label",
    open ? "Menyuni yopish" : "Menyuni ochish"
  );
}

if (burger && nav) {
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
}

/* =========================
   KATALOG FILTRLARI VA QIDIRUV
========================= */

const products = Array.from(document.querySelectorAll(".product"));
const filterButtons = Array.from(document.querySelectorAll(".filter"));
const productSearch = $("productSearch");
const resultsCount = $("resultsCount");
const noResults = $("noResults");
let activeCategory = "all";

function filterProducts() {
  const query = productSearch ? productSearch.value.trim().toLocaleLowerCase() : "";
  let visibleCount = 0;

  products.forEach((product) => {
    const categoryMatches =
      activeCategory === "all" || product.dataset.category === activeCategory;
    const textMatches = product.textContent.toLocaleLowerCase().includes(query);
    const visible = categoryMatches && textMatches;

    product.hidden = !visible;
    if (visible) visibleCount += 1;
  });

  if (resultsCount) {
    resultsCount.textContent = `${visibleCount} ta ichimlik`;
  }

  if (noResults) {
    noResults.hidden = visibleCount > 0;
  }
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.filter || "all";

    filterButtons.forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("is-active", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });

    filterProducts();
  });
});

if (productSearch) {
  productSearch.addEventListener("input", filterProducts);
}

/* =========================
   SAVAT
========================= */

let cart = {};

try {
  cart = JSON.parse(localStorage.getItem("cart")) || {};
} catch (error) {
  cart = {};
}

const total = () =>
  Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

function renderCart(announce) {
  const cartCount = $("cartCount");
  const live = $("live");

  if (cartCount) {
    cartCount.textContent = total();
  }

  if (cartButton) {
    cartButton.setAttribute(
      "aria-label",
      `Savat, mahsulotlar soni: ${total()}`
    );
  }

  if (announce && live) {
    live.textContent = announce;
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

    if (!name) return;

    cart[name] = (cart[name] || 0) + 1;

    renderCart(`${name} savatga qo'shildi. Jami: ${total()}`);
  });
});

const cartButton = $("cart");

if (cartButton) {
  cartButton.addEventListener("click", () => {
    const items = Object.entries(cart)
      .map(([name, quantity]) => `${name} × ${quantity}`)
      .join(", ");

    const msg = $("msg");

    if (items && msg) {
      msg.value = "Buyurtma: " + items;
    }
  });
}

renderCart();

/* =========================
   BUYURTMA FORMASI
========================= */

const form = $("form");
const statusEl = $("status");
const submitBtn = $("submitBtn");

const fields = {
  name: $("name"),
  phone: $("phone")
};

function setError(field, message) {
  if (!field) return;

  const errorElement = $(field.id + "Err");

  if (errorElement) {
    errorElement.textContent = message;
  }

  field.setAttribute(
    "aria-invalid",
    message ? "true" : "false"
  );
}

function validate() {
  const nameOk = fields.name.value.trim().length >= 2;
  const digits = fields.phone.value.replace(/\D/g, "");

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
  if (!statusEl) return;

  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
}

/* =========================
   TELEGRAMGA BUYURTMA YUBORISH
========================= */

if (form && submitBtn && fields.name && fields.phone) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    say("");

    const bad = validate();

    if (bad) {
      bad.focus();
      return;
    }

    const order = {
      name: fields.name.value.trim(),
      phone: fields.phone.value.trim(),
      message: $("msg") ? $("msg").value.trim() : "",
      items: Object.entries(cart).map(([name, quantity]) => ({
        name,
        quantity
      }))
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Yuborilmoqda...";

    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(order)
      });

      let result;

      try {
        result = await response.json();
      } catch (error) {
        throw new Error(`Server JSON javob bermadi (HTTP ${response.status}).`);
      }

      if (!response.ok || !result.ok) {
        throw new Error(
          result.error || `Buyurtma yuborilmadi (HTTP ${response.status}).`
        );
      }

      say(`Rahmat, ${order.name}! Buyurtmangiz yuborildi.`);

      form.reset();

      cart = {};
      renderCart();

    } catch (error) {
      console.error("Buyurtma xatosi:", error);

      const detail =
        error instanceof Error ? error.message : "Noma'lum xatolik";
      say(`Xatolik: ${detail}`, true);

    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Yuborish";
    }
  });
}

/* =========================
   XATOLARNI TOZALASH
========================= */

Object.values(fields).forEach((field) => {
  if (!field) return;

  field.addEventListener("input", () => {
    setError(field, "");
  });
});

/* =========================
   YIL
========================= */

const year = $("year");

if (year) {
  year.textContent = new Date().getFullYear();
}
