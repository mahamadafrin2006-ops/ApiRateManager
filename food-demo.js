const API_BASE =
  window.location.protocol === "file:" ||
    window.location.port === "5500" ||
    window.location.port === "5501"
    ? "http://localhost:3000"
    : window.location.origin;

const algorithmLabels = {
  fixed: "Fixed Window",
  sliding: "Sliding Window",
  token: "Token Bucket"
};

const CATEGORY_ORDER = [
  "South Indian",
  "North Indian",
  "Biryani",
  "Snacks and Beverages"
];

const CATEGORY_META = {
  "South Indian": {
    icon: "🥞",
    tagline: "Crisp dosas, fluffy idlis, golden vadas & banana-leaf thalis"
  },
  "North Indian": {
    icon: "🥘",
    tagline: "Rich tomato curries, slow-cooked dal & tandoori naan"
  },
  "Biryani": {
    icon: "🍚",
    tagline: "Fragrant saffron basmati dum-cooked to perfection"
  },
  "Snacks and Beverages": {
    icon: "☕",
    tagline: "Crispy street snacks, chilled mango lassi & kulhad chai"
  }
};

const FALLBACK_IMAGE =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#fff1e6"/>
      <text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" font-size="64">🍛</text>
      <text x="50%" y="66%" dominant-baseline="middle" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="#9a3412">DesiBite Kitchen</text>
    </svg>`
  );

const demoAlgorithmSelect = document.getElementById("demoAlgorithm");
const customerInput = document.getElementById("customerId");
const restaurantFilter = document.getElementById("restaurantFilter");
const quantityInput = document.getElementById("orderQuantity");
const menuSearchInput = document.getElementById("menuSearch");
const categoryPills = document.getElementById("categoryPills");
const featuredSection = document.getElementById("featuredSection");
const featuredTrack = document.getElementById("featuredTrack");
const menuGrid = document.getElementById("menuGrid");
const orderLogs = document.getElementById("foodOrderLogs");
const feedbackBanner = document.getElementById("orderFeedback");
const orderConfirmation = document.getElementById("orderConfirmation");
const rushOrderBtn = document.getElementById("rushOrderBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");
const refreshOrdersBtn = document.getElementById("refreshOrdersBtn");

// Cart elements
const cartToggleBtn = document.getElementById("cartToggleBtn");
const headerCartCount = document.getElementById("headerCartCount");
const headerCartTotal = document.getElementById("headerCartTotal");
const cartSection = document.getElementById("cartSection");
const cartItemSummary = document.getElementById("cartItemSummary");
const cartItemsEl = document.getElementById("cartItems");
const cartSubtotalEl = document.getElementById("cartSubtotal");
const cartTotalEl = document.getElementById("cartTotal");
const clearCartBtn = document.getElementById("clearCartBtn");
const placeCartOrderBtn = document.getElementById("placeCartOrderBtn");

// Hero carousel elements
const heroCarousel = document.getElementById("heroCarousel");
const heroSlides = Array.from(document.querySelectorAll(".hero-slide"));
const heroPrev = document.getElementById("heroPrev");
const heroNext = document.getElementById("heroNext");
const heroDots = document.getElementById("heroDots");

let menuItems = [];
let restaurants = [];
let isBusy = false;
let activeCategory = "all";
let searchTerm = "";
let heroIndex = 0;
let heroTimer = null;

// itemId -> quantity (1..20)
const cart = new Map();

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  const isWhole = Number.isInteger(num);
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

function getCustomerId() {
  return customerInput.value.trim();
}

function getAlgorithm() {
  return demoAlgorithmSelect.value;
}

function getQuantity() {
  const parsed = Number(quantityInput.value);
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 20);
}

function getItemById(itemId) {
  return menuItems.find(item => item.id === itemId) || null;
}

function getItemCategory(item) {
  if (item.category) return item.category;
  const kitchen = restaurants.find(r => r.id === item.restaurantId);
  return kitchen ? kitchen.cuisine : "Indian Specials";
}

function getCategories() {
  const available = new Set(menuItems.map(getItemCategory));
  const ordered = CATEGORY_ORDER.filter(cat => available.has(cat));
  available.forEach(cat => {
    if (!ordered.includes(cat)) ordered.push(cat);
  });
  return ordered;
}

function setBusy(busy) {
  isBusy = busy;
  rushOrderBtn.disabled = busy;
  resetDemoBtn.disabled = busy;
  refreshOrdersBtn.disabled = busy;
  document.querySelectorAll(".order-btn, .add-cart-btn, .qty-btn, .cart-remove-btn").forEach(btn => {
    btn.disabled = busy;
  });
  updateCartButtonsState();
}

function updateCartButtonsState() {
  const hasItems = cart.size > 0;
  clearCartBtn.disabled = isBusy || !hasItems;
  placeCartOrderBtn.disabled = isBusy || !hasItems;
}

function showFeedback(type, text) {
  feedbackBanner.className = `feedback-banner ${type}`;
  feedbackBanner.textContent = text;
}

function clearFeedback() {
  feedbackBanner.className = "feedback-banner hidden";
  feedbackBanner.textContent = "";
}

function clearConfirmation() {
  orderConfirmation.className = "order-confirmation hidden";
  orderConfirmation.innerHTML = "";
}

async function checkServer() {
  const status = document.getElementById("serverStatus");
  const dot = document.querySelector(".status-dot");

  try {
    const response = await fetch(`${API_BASE}/health`);
    if (!response.ok) throw new Error("Server unavailable");
    status.textContent = "Server Connected";
    dot.style.background = "#16a34a";
  } catch {
    status.textContent = "Server Offline";
    dot.style.background = "#dc2626";
  }
}

/* ---------------- Hero Carousel ---------------- */

function renderHeroDots() {
  if (!heroDots || heroSlides.length === 0) return;
  heroDots.innerHTML = heroSlides
    .map(
      (_, i) =>
        `<button type="button" class="hero-dot ${i === heroIndex ? "active" : ""}" data-slide-index="${i}" role="tab" aria-selected="${i === heroIndex}" aria-label="Go to slide ${i + 1}"></button>`
    )
    .join("");

  heroDots.querySelectorAll(".hero-dot").forEach(dot => {
    dot.addEventListener("click", () => {
      goToHeroSlide(Number(dot.dataset.slideIndex));
      restartHeroAutoplay();
    });
  });
}

function goToHeroSlide(index) {
  if (heroSlides.length === 0) return;
  heroIndex = (index + heroSlides.length) % heroSlides.length;
  heroSlides.forEach((slide, i) => {
    slide.classList.toggle("active", i === heroIndex);
  });
  renderHeroDots();
}

function startHeroAutoplay() {
  stopHeroAutoplay();
  heroTimer = setInterval(() => {
    goToHeroSlide(heroIndex + 1);
  }, 5500);
}

function stopHeroAutoplay() {
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
}

function restartHeroAutoplay() {
  startHeroAutoplay();
}

function initHeroCarousel() {
  if (!heroCarousel || heroSlides.length === 0) return;

  renderHeroDots();
  startHeroAutoplay();

  heroPrev?.addEventListener("click", () => {
    goToHeroSlide(heroIndex - 1);
    restartHeroAutoplay();
  });

  heroNext?.addEventListener("click", () => {
    goToHeroSlide(heroIndex + 1);
    restartHeroAutoplay();
  });

  heroCarousel.addEventListener("mouseenter", stopHeroAutoplay);
  heroCarousel.addEventListener("mouseleave", startHeroAutoplay);

  heroCarousel.querySelectorAll("[data-jump-category]").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetCategory = btn.dataset.jumpCategory;
      selectCategory(targetCategory);
      menuGrid.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

/* ---------------- Horizontal Carousel Helpers ---------------- */

function scrollCarouselTrack(trackEl, direction) {
  if (!trackEl) return;
  const card = trackEl.querySelector(".dish-card");
  const step = card ? card.getBoundingClientRect().width + 18 : 300;
  trackEl.scrollBy({
    left: direction * Math.max(step * 2, 320),
    behavior: "smooth"
  });
}

function bindCarouselArrows(root = document) {
  root.querySelectorAll("[data-scroll-target]").forEach(btn => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.scrollTarget);
      const dir = Number(btn.dataset.scrollDir) || 1;
      scrollCarouselTrack(target, dir);
    });
  });
}

function slugifyId(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/* ---------------- Filtering & Category Pills ---------------- */

function getVisibleMenuItems() {
  const selectedRestaurant = restaurantFilter.value;
  const query = searchTerm.trim().toLowerCase();

  return menuItems.filter(item => {
    const matchesRestaurant =
      selectedRestaurant === "all" || item.restaurantId === selectedRestaurant;
    const matchesCategory =
      activeCategory === "all" || getItemCategory(item) === activeCategory;
    const matchesQuery =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.restaurantName.toLowerCase().includes(query) ||
      getItemCategory(item).toLowerCase().includes(query);

    return matchesRestaurant && matchesCategory && matchesQuery;
  });
}

function renderCategoryPills() {
  const categories = getCategories();
  categoryPills.innerHTML = [
    `<button type="button" class="category-pill ${activeCategory === "all" ? "active" : ""}" data-category="all">All Dishes (${menuItems.length})</button>`,
    ...categories.map(cat => {
      const count = menuItems.filter(item => getItemCategory(item) === cat).length;
      const icon = CATEGORY_META[cat]?.icon || "🍽️";
      return `<button type="button" class="category-pill ${activeCategory === cat ? "active" : ""}" data-category="${escapeHTML(cat)}">${icon} ${escapeHTML(cat)} (${count})</button>`;
    })
  ].join("");

  categoryPills.querySelectorAll(".category-pill").forEach(pill => {
    pill.addEventListener("click", () => selectCategory(pill.dataset.category));
  });
}

function selectCategory(category) {
  activeCategory = category;

  if (category === "all") {
    restaurantFilter.value = "all";
  } else {
    const matchKitchen = restaurants.find(r => r.cuisine === category);
    if (matchKitchen) {
      restaurantFilter.value = matchKitchen.id;
    }
  }

  renderCategoryPills();
  renderMenu();
}

/* ---------------- Dish Cards & Menu Rendering ---------------- */

function getDietBadge(item) {
  if (item.isEgg) {
    return `<span class="diet-badge egg" title="Contains Egg" aria-label="Contains Egg"><span></span></span>`;
  }
  if (item.isVeg === false) {
    return `<span class="diet-badge non-veg" title="Non-Vegetarian" aria-label="Non-Vegetarian"><span></span></span>`;
  }
  return `<span class="diet-badge veg" title="Vegetarian" aria-label="Vegetarian"><span></span></span>`;
}

function buildDishCardHTML(item) {
  const qty = cart.get(item.id) || 0;
  const imgSrc = item.image ? escapeHTML(item.image) : FALLBACK_IMAGE;
  const rating = item.rating ? Number(item.rating).toFixed(1) : "4.6";
  const prepTime = item.prepTime ? escapeHTML(item.prepTime) : "15-20 mins";
  const disabledAttr = isBusy ? "disabled" : "";

  const cartActionHTML =
    qty > 0
      ? `<div class="card-qty-stepper" data-item-id="${escapeHTML(item.id)}">
           <button type="button" class="qty-btn" data-cart-action="dec" data-item-id="${escapeHTML(item.id)}" aria-label="Decrease quantity of ${escapeHTML(item.name)}" ${disabledAttr}>−</button>
           <span class="qty-value">${qty}</span>
           <button type="button" class="qty-btn" data-cart-action="inc" data-item-id="${escapeHTML(item.id)}" aria-label="Increase quantity of ${escapeHTML(item.name)}" ${disabledAttr}>+</button>
         </div>`
      : `<button type="button" class="add-cart-btn" data-cart-action="add" data-item-id="${escapeHTML(item.id)}" ${disabledAttr}>
           + Add to Cart
         </button>`;

  return `
    <article class="menu-card dish-card">
      <div class="dish-img-wrap">
        <img
          src="${imgSrc}"
          alt="${escapeHTML(item.name)}"
          class="dish-img"
          loading="lazy"
        >
        <span class="dish-rating-badge">★ ${rating}</span>
        <span class="dish-time-badge">${prepTime}</span>
      </div>
      <div class="dish-body">
        <div class="dish-meta-row">
          <div class="dish-diet-kitchen">
            ${getDietBadge(item)}
            <span class="restaurant-badge">${escapeHTML(item.restaurantName)}</span>
          </div>
          <span class="menu-price">${formatINR(item.price)}</span>
        </div>
        <h3>${escapeHTML(item.name)}</h3>
        <p class="menu-desc">${escapeHTML(item.description)}</p>
        <div class="dish-actions">
          ${cartActionHTML}
          <button type="button" class="order-btn quick-order-btn" data-item-id="${escapeHTML(item.id)}" ${disabledAttr}>
            Order Now
          </button>
        </div>
      </div>
    </article>
  `;
}

function wireDishInteractions(container) {
  container.querySelectorAll(".dish-img").forEach(img => {
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = "true";
      img.src = FALLBACK_IMAGE;
    });
  });

  container.querySelectorAll(".order-btn").forEach(button => {
    button.addEventListener("click", () => handleSingleOrder(button.dataset.itemId));
  });

  container.querySelectorAll("[data-cart-action]").forEach(button => {
    button.addEventListener("click", () => {
      const { cartAction, itemId } = button.dataset;
      if (cartAction === "add" || cartAction === "inc") {
        updateCartItem(itemId, 1);
      } else if (cartAction === "dec") {
        updateCartItem(itemId, -1);
      }
    });
  });
}

function renderFeaturedCarousel() {
  const featuredItems = menuItems.filter(item => item.featured);
  const itemsToShow = featuredItems.length > 0 ? featuredItems : menuItems.slice(0, 6);

  const shouldShowFeatured =
    activeCategory === "all" &&
    restaurantFilter.value === "all" &&
    !searchTerm.trim();

  featuredSection.classList.toggle("hidden", !shouldShowFeatured);

  if (itemsToShow.length === 0) {
    featuredTrack.innerHTML = `<p class="empty-message">No featured dishes available.</p>`;
    return;
  }

  featuredTrack.innerHTML = itemsToShow.map(buildDishCardHTML).join("");
  wireDishInteractions(featuredTrack);
}

function renderMenu() {
  const visibleItems = getVisibleMenuItems();
  const isUnfiltered =
    activeCategory === "all" &&
    restaurantFilter.value === "all" &&
    !searchTerm.trim();

  renderFeaturedCarousel();

  if (visibleItems.length === 0) {
    menuGrid.innerHTML = `
      <div class="card">
        <p class="empty-message">No Indian dishes match your current filter or search.</p>
      </div>
    `;
    return;
  }

  if (isUnfiltered) {
    const categories = getCategories();
    menuGrid.innerHTML = categories
      .map(cat => {
        const items = visibleItems.filter(item => getItemCategory(item) === cat);
        if (items.length === 0) return "";
        const meta = CATEGORY_META[cat] || { icon: "🍽️", tagline: "Freshly prepared Indian dishes" };
        const trackId = `track-${slugifyId(cat)}`;

        return `
          <section class="card carousel-section category-section">
            <div class="section-heading">
              <div>
                <h2>${meta.icon} ${escapeHTML(cat)} <span class="cat-count">${items.length}</span></h2>
                <span class="description">${escapeHTML(meta.tagline)}</span>
              </div>
              <div class="carousel-nav-btns">
                <button type="button" class="carousel-arrow" data-scroll-target="${trackId}" data-scroll-dir="-1" aria-label="Scroll ${escapeHTML(cat)} left">‹</button>
                <button type="button" class="carousel-arrow" data-scroll-target="${trackId}" data-scroll-dir="1" aria-label="Scroll ${escapeHTML(cat)} right">›</button>
              </div>
            </div>
            <div id="${trackId}" class="dish-carousel-track">
              ${items.map(buildDishCardHTML).join("")}
            </div>
          </section>
        `;
      })
      .join("");

    bindCarouselArrows(menuGrid);
    wireDishInteractions(menuGrid);
    return;
  }

  const headingLabel =
    activeCategory !== "all"
      ? activeCategory
      : restaurantFilter.value !== "all"
        ? restaurants.find(r => r.id === restaurantFilter.value)?.name || "Menu"
        : `Search Results for "${searchTerm.trim()}"`;

  menuGrid.innerHTML = `
    <section class="card category-section">
      <div class="section-heading">
        <div>
          <h2>${escapeHTML(headingLabel)} <span class="cat-count">${visibleItems.length}</span></h2>
          <span class="description">Add items to your cart or click "Order Now" to test rate limiting</span>
        </div>
        <button type="button" class="clear-btn" id="resetFilterBtn">Show All</button>
      </div>
      <div class="menu-grid filtered-menu-grid">
        ${visibleItems.map(buildDishCardHTML).join("")}
      </div>
    </section>
  `;

  document.getElementById("resetFilterBtn")?.addEventListener("click", () => {
    searchTerm = "";
    menuSearchInput.value = "";
    selectCategory("all");
  });

  wireDishInteractions(menuGrid);
}

/* ---------------- Cart State & Checkout ---------------- */

function updateCartItem(itemId, delta) {
  const item = getItemById(itemId);
  if (!item) return;

  const currentQty = cart.get(itemId) || 0;
  const nextQty = currentQty + delta;

  if (nextQty <= 0) {
    cart.delete(itemId);
  } else if (nextQty > 20) {
    showFeedback("blocked", `Maximum 20 units allowed per order for ${item.name}.`);
    return;
  } else {
    cart.set(itemId, nextQty);
  }

  renderCart();
  renderMenu();
}

function removeCartItem(itemId) {
  cart.delete(itemId);
  renderCart();
  renderMenu();
}

function clearCart() {
  cart.clear();
  renderCart();
  renderMenu();
}

function getCartTotals() {
  let itemCount = 0;
  let subtotal = 0;

  for (const [itemId, qty] of cart.entries()) {
    const item = getItemById(itemId);
    if (!item) continue;
    itemCount += qty;
    subtotal += item.price * qty;
  }

  return {
    itemCount,
    subtotal: Number(subtotal.toFixed(2)),
    total: Number(subtotal.toFixed(2))
  };
}

function renderCart() {
  const { itemCount, subtotal, total } = getCartTotals();

  headerCartCount.textContent = itemCount;
  headerCartTotal.textContent = formatINR(total);
  cartItemSummary.textContent =
    itemCount === 1 ? "1 item selected" : `${itemCount} items selected`;
  cartSubtotalEl.textContent = formatINR(subtotal);
  cartTotalEl.textContent = formatINR(total);
  placeCartOrderBtn.textContent = `Place Order • ${formatINR(total)}`;

  if (cart.size === 0) {
    cartItemsEl.innerHTML = `
      <div class="cart-empty">
        <span class="cart-empty-icon" aria-hidden="true">🍽️</span>
        <p>Your cart is empty</p>
        <span>Add South Indian tiffins, North Indian curries, biryani, or chai to begin.</span>
      </div>
    `;
    updateCartButtonsState();
    return;
  }

  const rows = [];
  for (const [itemId, qty] of cart.entries()) {
    const item = getItemById(itemId);
    if (!item) continue;
    const lineTotal = item.price * qty;
    const disabledAttr = isBusy ? "disabled" : "";

    rows.push(`
      <div class="cart-item-row">
        <img
          src="${escapeHTML(item.image || FALLBACK_IMAGE)}"
          alt="${escapeHTML(item.name)}"
          class="cart-item-thumb"
        >
        <div class="cart-item-info">
          <div class="cart-item-title-row">
            ${getDietBadge(item)}
            <strong>${escapeHTML(item.name)}</strong>
          </div>
          <span class="cart-item-sub">${escapeHTML(item.restaurantName)} • ${formatINR(item.price)} each</span>
          <div class="cart-item-controls">
            <div class="cart-qty-stepper">
              <button type="button" class="qty-btn" data-cart-dec="${escapeHTML(item.id)}" aria-label="Decrease ${escapeHTML(item.name)}" ${disabledAttr}>−</button>
              <span class="qty-value">${qty}</span>
              <button type="button" class="qty-btn" data-cart-inc="${escapeHTML(item.id)}" aria-label="Increase ${escapeHTML(item.name)}" ${disabledAttr}>+</button>
            </div>
            <span class="cart-line-price">${formatINR(lineTotal)}</span>
            <button type="button" class="cart-remove-btn" data-cart-remove="${escapeHTML(item.id)}" aria-label="Remove ${escapeHTML(item.name)}" ${disabledAttr}>✕</button>
          </div>
        </div>
      </div>
    `);
  }

  cartItemsEl.innerHTML = rows.join("");

  cartItemsEl.querySelectorAll(".cart-item-thumb").forEach(img => {
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = "true";
      img.src = FALLBACK_IMAGE;
    });
  });

  cartItemsEl.querySelectorAll("[data-cart-dec]").forEach(btn => {
    btn.addEventListener("click", () => updateCartItem(btn.dataset.cartDec, -1));
  });
  cartItemsEl.querySelectorAll("[data-cart-inc]").forEach(btn => {
    btn.addEventListener("click", () => updateCartItem(btn.dataset.cartInc, 1));
  });
  cartItemsEl.querySelectorAll("[data-cart-remove]").forEach(btn => {
    btn.addEventListener("click", () => removeCartItem(btn.dataset.cartRemove));
  });

  updateCartButtonsState();
}

function renderOrderConfirmation(accepted, blocked, customerId, algorithm) {
  if (accepted.length === 0 && blocked.length === 0) {
    clearConfirmation();
    return;
  }

  const totalAcceptedAmount = accepted.reduce((sum, entry) => sum + entry.totalPrice, 0);
  const algoLabel = algorithmLabels[algorithm] || algorithm;

  const isPartial = accepted.length > 0 && blocked.length > 0;
  const isAllBlocked = accepted.length === 0 && blocked.length > 0;
  const stateClass = isAllBlocked ? "blocked" : isPartial ? "partial" : "allowed";

  const title = isAllBlocked
    ? `Order Rate-Limited (HTTP 429)`
    : isPartial
      ? `Partially Confirmed (${accepted.length} Accepted, ${blocked.length} Blocked)`
      : `Order Confirmed! 🎉`;

  const acceptedHTML =
    accepted.length > 0
      ? `<ul class="receipt-list">
          ${accepted
        .map(
          o =>
            `<li><span><strong>${escapeHTML(o.orderId)}</strong> — ${escapeHTML(o.itemName)} × ${o.quantity}</span><span>${formatINR(o.totalPrice)}</span></li>`
        )
        .join("")}
        </ul>
        <div class="receipt-total">
          <span>Confirmed Total (${escapeHTML(customerId)} • ${escapeHTML(algoLabel)})</span>
          <strong>${formatINR(totalAcceptedAmount)}</strong>
        </div>`
      : "";

  const blockedHTML =
    blocked.length > 0
      ? `<div class="receipt-blocked">
          <p>Rate-limited (kept in cart so you can retry after the window resets):</p>
          <ul>
            ${blocked.map(b => `<li>${escapeHTML(b.itemName)} × ${b.quantity} — HTTP 429</li>`).join("")}
          </ul>
        </div>`
      : "";

  orderConfirmation.className = `order-confirmation ${stateClass}`;
  orderConfirmation.innerHTML = `
    <div class="receipt-header">
      <h3>${title}</h3>
      <button type="button" class="receipt-close" id="closeConfirmationBtn" aria-label="Dismiss confirmation">✕</button>
    </div>
    ${acceptedHTML}
    ${blockedHTML}
  `;

  document.getElementById("closeConfirmationBtn")?.addEventListener("click", clearConfirmation);
}

/* ---------------- Backend API Calls (Unchanged Endpoints) ---------------- */

async function loadMenu() {
  const response = await fetch(`${API_BASE}/api/food/menu`);
  if (!response.ok) {
    throw new Error("Could not load Indian food menu");
  }

  const data = await response.json();
  restaurants = data.restaurants || [];
  menuItems = data.items || [];

  if (data.limit && data.windowSeconds) {
    document.getElementById("policySummary").textContent =
      `Active policy: ${data.limit} orders per ${data.windowSeconds}s per kitchen & customer pair.`;
  }

  restaurantFilter.innerHTML = `
    <option value="all">All Kitchens &amp; Categories</option>
    ${restaurants
      .map(
        r =>
          `<option value="${escapeHTML(r.id)}">${escapeHTML(r.name)} (${escapeHTML(r.cuisine)})</option>`
      )
      .join("")}
  `;

  renderCategoryPills();
  renderCart();
  renderMenu();
}

async function loadOrders() {
  const response = await fetch(`${API_BASE}/api/food/orders`);
  if (!response.ok) {
    throw new Error("Could not fetch order history");
  }

  const data = await response.json();
  const summary = data.summary || { total: 0, accepted: 0, rateLimited: 0 };
  const orders = data.orders || [];

  document.getElementById("foodTotalOrders").textContent = summary.total;
  document.getElementById("foodAcceptedOrders").textContent = summary.accepted;
  document.getElementById("foodBlockedOrders").textContent = summary.rateLimited;
  document.getElementById("foodRemainingQuota").textContent =
    orders.length > 0 ? orders[0].remaining : "-";

  if (orders.length === 0) {
    orderLogs.innerHTML = `
      <tr>
        <td colspan="8" class="empty-message">
          No orders placed yet. Add dishes to your cart or click Order Now to begin!
        </td>
      </tr>
    `;
    return;
  }

  orderLogs.innerHTML = orders
    .map(order => {
      const time = new Date(order.timestamp).toLocaleTimeString();
      const statusClass = order.allowed ? "status-allowed" : "status-blocked";
      const statusLabel = order.allowed ? "ACCEPTED" : "RATE_LIMITED";

      return `
        <tr>
          <td>${escapeHTML(time)}</td>
          <td><strong>${escapeHTML(order.orderId)}</strong></td>
          <td>${escapeHTML(order.customerId)}</td>
          <td>${escapeHTML(order.restaurantName)}</td>
          <td>${escapeHTML(order.itemName)} × ${order.quantity} (${formatINR(order.totalPrice)})</td>
          <td>${escapeHTML(algorithmLabels[order.algorithm] || order.algorithm)}</td>
          <td>${order.remaining}</td>
          <td><span class="${statusClass}">${statusLabel}</span></td>
        </tr>
      `;
    })
    .join("");
}

async function placeOrder(itemId, qtyOverride = null) {
  const customerId = getCustomerId();
  if (!customerId) {
    throw new Error("Please enter a Customer ID");
  }

  const quantity = qtyOverride ?? getQuantity();

  const response = await fetch(`${API_BASE}/api/food/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerId,
      itemId,
      quantity,
      algorithm: getAlgorithm()
    })
  });

  const data = await response.json();

  if (!response.ok && response.status !== 429) {
    throw new Error(data.error || "Order request failed");
  }

  return { status: response.status, data };
}

async function handleSingleOrder(itemId) {
  if (isBusy) return;
  setBusy(true);

  try {
    const { status, data } = await placeOrder(itemId);
    await loadOrders();

    if (status === 201) {
      const order = data.order;
      showFeedback(
        "allowed",
        `${data.message} (${formatINR(order.totalPrice)}) — Remaining quota: ${data.remaining}`
      );
      renderOrderConfirmation([order], [], order.customerId, order.algorithm);
    } else {
      showFeedback("blocked", data.error);
      if (data.order) {
        renderOrderConfirmation([], [data.order], data.order.customerId, data.order.algorithm);
      }
    }
  } catch (error) {
    showFeedback("blocked", error.message);
  } finally {
    setBusy(false);
  }
}

async function handlePlaceCartOrder() {
  if (isBusy || cart.size === 0) return;

  const customerId = getCustomerId();
  if (!customerId) {
    showFeedback("blocked", "Please enter a Customer ID before placing your order.");
    customerInput.focus();
    return;
  }

  const algorithm = getAlgorithm();
  const entries = Array.from(cart.entries());
  const accepted = [];
  const blocked = [];

  setBusy(true);

  try {
    for (const [itemId, qty] of entries) {
      const { status, data } = await placeOrder(itemId, qty);
      if (status === 201 && data.order) {
        accepted.push(data.order);
        cart.delete(itemId);
      } else if (status === 429 && data.order) {
        blocked.push(data.order);
      }
    }

    renderCart();
    renderMenu();
    await loadOrders();
    renderOrderConfirmation(accepted, blocked, customerId, algorithm);

    if (blocked.length === 0) {
      const totalAmt = accepted.reduce((s, o) => s + o.totalPrice, 0);
      showFeedback(
        "allowed",
        `Order confirmed! ${accepted.length} item line(s) accepted totaling ${formatINR(totalAmt)}.`
      );
    } else if (accepted.length > 0) {
      showFeedback(
        "blocked",
        `${accepted.length} item line(s) accepted, ${blocked.length} rate-limited (HTTP 429). Blocked items remain in your cart.`
      );
    } else {
      showFeedback(
        "blocked",
        `All ${blocked.length} item line(s) were rate-limited (HTTP 429). Please wait for the rate-limit window to reset.`
      );
    }
  } catch (error) {
    showFeedback("blocked", error.message);
  } finally {
    setBusy(false);
  }
}

/* ---------------- Event Listeners ---------------- */

cartToggleBtn?.addEventListener("click", () => {
  cartSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

clearCartBtn.addEventListener("click", clearCart);
placeCartOrderBtn.addEventListener("click", handlePlaceCartOrder);

rushOrderBtn.addEventListener("click", async () => {
  if (isBusy) return;

  const visibleItems = getVisibleMenuItems();
  if (visibleItems.length === 0) {
    showFeedback("blocked", "No dish available to simulate orders.");
    return;
  }

  const targetItem = visibleItems[0];
  setBusy(true);

  try {
    let accepted = 0;
    let blocked = 0;

    for (let i = 0; i < 10; i++) {
      const { status } = await placeOrder(targetItem.id);
      if (status === 201) {
        accepted++;
      } else {
        blocked++;
      }
    }

    await loadOrders();
    showFeedback(
      blocked > 0 ? "blocked" : "allowed",
      `10-Order Rush for "${targetItem.name}" (${targetItem.restaurantName}): ${accepted} accepted, ${blocked} rate-limited (429).`
    );
  } catch (error) {
    showFeedback("blocked", error.message);
  } finally {
    setBusy(false);
  }
});

resetDemoBtn.addEventListener("click", async () => {
  if (isBusy) return;
  setBusy(true);

  try {
    const response = await fetch(`${API_BASE}/api/food/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });

    if (!response.ok) {
      throw new Error("Could not reset food demo");
    }

    clearFeedback();
    clearConfirmation();
    await loadOrders();
    showFeedback("allowed", "Food demo orders and rate-limit state reset.");
  } catch (error) {
    showFeedback("blocked", error.message);
  } finally {
    setBusy(false);
  }
});

refreshOrdersBtn.addEventListener("click", async () => {
  if (isBusy) return;
  try {
    await loadOrders();
  } catch (error) {
    showFeedback("blocked", error.message);
  }
});

restaurantFilter.addEventListener("change", () => {
  const val = restaurantFilter.value;
  if (val === "all") {
    activeCategory = "all";
  } else {
    const kitchen = restaurants.find(r => r.id === val);
    activeCategory = kitchen ? kitchen.cuisine : "all";
  }
  renderCategoryPills();
  renderMenu();
});

menuSearchInput.addEventListener("input", () => {
  searchTerm = menuSearchInput.value;
  renderMenu();
});

async function init() {
  initHeroCarousel();
  bindCarouselArrows(document);
  checkServer();
  setInterval(checkServer, 5000);

  try {
    await loadMenu();
    await loadOrders();
  } catch (error) {
    showFeedback("blocked", `Backend error: ${error.message}`);
  }
}

init();
