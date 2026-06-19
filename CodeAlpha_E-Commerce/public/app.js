const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

function getPreferredTheme() {
  const savedTheme = localStorage.getItem("codealphaTheme");
  if (savedTheme) return savedTheme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("codealphaTheme", theme);

  const toggle = document.getElementById("themeToggle");
  if (!toggle) return;

  const isDark = theme === "dark";
  toggle.textContent = isDark ? "Sun" : "Moon";
  toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
}

function initializeThemeToggle() {
  applyTheme(getPreferredTheme());

  const toggle = document.getElementById("themeToggle");
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
  });
}

function getCart() {
  return JSON.parse(localStorage.getItem("codealphaCart") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("codealphaCart", JSON.stringify(cart));
  updateCartCount();
}

function addToCart(product, quantity = 1) {
  const cart = getCart();
  const existing = cart.find((item) => item.productId === product.id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity
    });
  }
  saveCart(cart);
}

function updateCartCount() {
  const count = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll("#cartCount").forEach((element) => {
    element.textContent = count;
  });
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

async function refreshAuthLink() {
  const link = document.getElementById("authLink");
  if (!link) return;

  try {
    const { user } = await api("/api/me");
    if (!user) {
      link.textContent = "Login";
      link.href = "login.html";
      return;
    }

    link.textContent = `Logout (${user.name.split(" ")[0]})`;
    link.href = "#";
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      await api("/api/logout", { method: "POST" });
      window.location.href = "index.html";
    });
  } catch {
    link.textContent = "Login";
    link.href = "login.html";
  }
}

updateCartCount();
initializeThemeToggle();
refreshAuthLink();
