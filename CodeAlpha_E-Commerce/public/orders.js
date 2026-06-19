const ordersList = document.getElementById("ordersList");

async function loadOrders() {
  try {
    const orders = await api("/api/orders");
    if (orders.length === 0) {
      ordersList.innerHTML = '<p class="empty-state">No orders yet.</p>';
      return;
    }

    ordersList.innerHTML = orders
      .map(
        (order) => `
          <article class="order-card">
            <div class="order-top">
              <div>
                <strong>Order #${order.id}</strong>
                <p class="muted">${new Date(order.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <strong>${currency.format(order.total)}</strong>
                <p class="muted">${order.status}</p>
              </div>
            </div>
            ${order.items
              .map(
                (item) => `
                  <div class="order-item">
                    <img src="${item.image}" alt="${item.name}">
                    <span>${item.name} x ${item.quantity}</span>
                    <strong>${currency.format(item.price * item.quantity)}</strong>
                  </div>
                `
              )
              .join("")}
            <p class="muted">Ship to ${order.shippingAddress}, ${order.shippingCity}. Phone: ${order.shippingPhone}</p>
          </article>
        `
      )
      .join("");
  } catch (error) {
    ordersList.innerHTML = `<p class="empty-state">${error.message} <a href="login.html">Login</a></p>`;
  }
}

loadOrders();
