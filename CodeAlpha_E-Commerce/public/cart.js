const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutMessage = document.getElementById("checkoutMessage");

function renderCart() {
  const cart = getCart();
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  cartTotal.textContent = currency.format(total);

  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="empty-state">Your cart is empty.</p>';
    return;
  }

  cartItems.innerHTML = cart
    .map(
      (item) => `
        <article class="cart-item">
          <img src="${item.image}" alt="${item.name}">
          <div>
            <h3>${item.name}</h3>
            <p class="muted">${currency.format(item.price)} each</p>
            <strong>${currency.format(item.price * item.quantity)}</strong>
          </div>
          <div class="qty-control">
            <label>
              Quantity
              <input type="number" min="1" value="${item.quantity}" data-qty="${item.productId}">
            </label>
            <button class="secondary" data-remove="${item.productId}">Remove</button>
          </div>
        </article>
      `
    )
    .join("");

  cartItems.querySelectorAll("[data-qty]").forEach((input) => {
    input.addEventListener("change", () => {
      const updated = getCart().map((item) =>
        item.productId === Number(input.dataset.qty)
          ? { ...item, quantity: Math.max(1, Number(input.value)) }
          : item
      );
      saveCart(updated);
      renderCart();
    });
  });

  cartItems.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      saveCart(getCart().filter((item) => item.productId !== Number(button.dataset.remove)));
      renderCart();
    });
  });
}

checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  checkoutMessage.textContent = "";
  checkoutMessage.classList.remove("success");

  const cart = getCart();
  const formData = new FormData(checkoutForm);

  try {
    const result = await api("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity
        })),
        shipping: {
          address: formData.get("address"),
          city: formData.get("city"),
          phone: formData.get("phone")
        }
      })
    });
    saveCart([]);
    checkoutMessage.classList.add("success");
    checkoutMessage.textContent = `Order #${result.orderId} placed successfully.`;
    renderCart();
  } catch (error) {
    checkoutMessage.textContent = error.message;
    if (error.message.includes("log in")) {
      setTimeout(() => {
        window.location.href = "login.html";
      }, 900);
    }
  }
});

renderCart();
