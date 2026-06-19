const detail = document.getElementById("productDetail");
const productId = new URLSearchParams(window.location.search).get("id");

async function loadProduct() {
  const product = await api(`/api/products/${productId}`);
  detail.innerHTML = `
    <img src="${product.image}" alt="${product.name}">
    <div class="detail-copy">
      <p class="eyebrow">${product.category}</p>
      <h1>${product.name}</h1>
      <strong class="price">${currency.format(product.price)}</strong>
      <p>${product.description}</p>
      <p class="muted">${product.stock} in stock</p>
      <button id="addDetailButton">Add to Cart</button>
      <a class="button secondary" href="cart.html">View Cart</a>
    </div>
  `;

  document.getElementById("addDetailButton").addEventListener("click", () => {
    addToCart(product);
    document.getElementById("addDetailButton").textContent = "Added to Cart";
  });
}

if (!productId) {
  detail.innerHTML = '<p class="empty-state">Product not found.</p>';
} else {
  loadProduct().catch(() => {
    detail.innerHTML = '<p class="empty-state">Unable to load this product.</p>';
  });
}
