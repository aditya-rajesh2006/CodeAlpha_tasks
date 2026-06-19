const grid = document.getElementById("productGrid");
const categoryFilter = document.getElementById("categoryFilter");
let products = [];

function renderProducts() {
  const selected = categoryFilter.value;
  const visible = selected === "all"
    ? products
    : products.filter((product) => product.category === selected);

  grid.innerHTML = visible
    .map(
      (product) => `
        <article class="product-card">
          <img src="${product.image}" alt="${product.name}">
          <div class="product-info">
            <p class="muted">${product.category}</p>
            <h3>${product.name}</h3>
            <p class="muted">${product.shortDescription}</p>
            <strong class="price">${currency.format(product.price)}</strong>
            <div class="card-actions">
              <a class="button secondary" href="product.html?id=${product.id}">Details</a>
              <button data-product="${product.id}">Add to Cart</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");

  grid.querySelectorAll("button[data-product]").forEach((button) => {
    button.addEventListener("click", () => {
      const product = products.find((item) => item.id === Number(button.dataset.product));
      addToCart(product);
      button.textContent = "Added";
      setTimeout(() => {
        button.textContent = "Add to Cart";
      }, 900);
    });
  });
}

async function loadProducts() {
  products = await api("/api/products");
  const categories = [...new Set(products.map((product) => product.category))];
  categoryFilter.innerHTML += categories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("");
  renderProducts();
}

categoryFilter.addEventListener("change", renderProducts);
loadProducts().catch(() => {
  grid.innerHTML = '<p class="empty-state">Unable to load products.</p>';
});
