"use strict";
const $ = (id) => document.getElementById(id);

/* ---- Sozlama: forma yuboriladigan manzil (masalan Formspree) ---- */
const ENDPOINT = ""; // "https://formspree.io/f/XXXXXXXX"

/* ---- Menyu ---- */
const burger = $("burger"), nav = $("nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Menyuni yopish" : "Menyuni ochish");
}
burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { setMenu(false); burger.focus(); } });
document.addEventListener("click", (e) => {
  if (!e.target.closest(".header")) setMenu(false);
});
window.matchMedia("(min-width: 761px)").addEventListener("change", () => setMenu(false));

/* ---- Savat (localStorage'da saqlanadi) ---- */
let cart = {};
try { cart = JSON.parse(localStorage.getItem("cart")) || {}; } catch { cart = {}; }
const total = () => Object.values(cart).reduce((a, b) => a + b, 0);

function renderCart(announce) {
  $("cartCount").textContent = total();
  if (announce) $("live").textContent = announce;
  try { localStorage.setItem("cart", JSON.stringify(cart)); } catch {}
}
document.querySelectorAll(".add").forEach((btn) => {
  btn.addEventListener("click", () => {
    const name = btn.dataset.name;
    cart[name] = (cart[name] || 0) + 1;
    renderCart(`${name} savatga qo'shildi. Jami: ${total()}`);
  });
});
$("cart").addEventListener("click", () => {   // savat bosilsa, buyurtma matni tayyor bo'ladi
  const items = Object.entries(cart).map(([n, q]) => `${n} × ${q}`).join(", ");
  if (items) $("msg").value = "Buyurtma: " + items;
});
renderCart();

/* ---- Forma ---- */
const form = $("form"), statusEl = $("status"), btn = $("submitBtn");
const fields = { name: $("name"), phone: $("phone") };

function setError(field, text) {
  $(field.id + "Err").textContent = text;
  field.setAttribute("aria-invalid", text ? "true" : "false");
}
function validate() {
  const digits = fields.phone.value.replace(/\D/g, "");
  const nameOk = fields.name.value.trim().length >= 2;
  const phoneOk = digits.length === 9 || (digits.length === 12 && digits.startsWith("998"));
  setError(fields.name, nameOk ? "" : "Ismingizni kiriting.");
  setError(fields.phone, phoneOk ? "" : "Raqam 9 yoki 12 xonali bo'lsin (masalan, +998 90 123 45 67).");
  return nameOk ? (phoneOk ? null : fields.phone) : fields.name; // birinchi xato maydon
}
function say(text, isError) {
  statusEl.textContent = text;
  statusEl.classList.toggle("is-error", !!isError);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  say("");
  const bad = validate();
  if (bad) { bad.focus(); return; }
  const data = new FormData(form);
  if (data.get("website")) return;               // spam tuzog'i (honeypot)

  if (!ENDPOINT) {
    say("Demo rejim: forma hali serverga ulanmagan. script.js ichidagi ENDPOINT ni to'ldiring.", true);
    return;
  }
  btn.disabled = true; btn.textContent = "Yuborilmoqda...";
  try {
    const res = await fetch(ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(res.status);
    say(`Rahmat, ${fields.name.value.trim()}! Tez orada bog'lanamiz.`);
    form.reset(); cart = {}; renderCart();
  } catch {
    say("Yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.", true);
  } finally {
    btn.disabled = false; btn.textContent = "Yuborish";
  }
});
Object.values(fields).forEach((f) => f.addEventListener("input", () => setError(f, "")));

$("year").textContent = new Date().getFullYear();
