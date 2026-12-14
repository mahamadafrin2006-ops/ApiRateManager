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

const demoAlgorithmSelect = document.getElementById("demoAlgorithm");
const customerInput = document.getElementById("customerId");
const restaurantFilter = document.getElementById("restaurantFilter");
const quantityInput = document.getElementById("orderQuantity");
const menuGrid = document.getElementById("menuGrid");
const orderLogs = document.getElementById("foodOrderLogs");
const feedbackBanner = document.getElementById("orderFeedback");
const rushOrderBtn = document.getElementById("rushOrderBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");
const refreshOrdersBtn = document.getElementById("refreshOrdersBtn");

let menuItems = [];
let restaurants = [];
let isBusy = false;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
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

function setBusy(busy) {
  isBusy = busy;
  rushOrderBtn.disabled = busy;
  resetDemoBtn.disabled = busy;
  refreshOrdersBtn.disabled = busy;
  document.querySelectorAll(".order-btn").forEach(btn => {
    btn.disabled = busy;
  });
}

function showFeedback(type, text) {
  feedbackBanner.className = `feedback-banner ${type}`;
  feedbackBanner.textContent = text;
}

function clearFeedback() {
  feedbackBanner.className = "feedback-banner hidden";
  feedbackBanner.textContent = "";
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

function getVisibleMenuItems() {
  const selectedRestaurant = restaurantFilter.value;
  if (selectedRestaurant === "all") {
    return menuItems;
  }
  return menuItems.filter(item => item.restaurantId === selectedRestaurant);
}

function renderMenu() {
  const visibleItems = getVisibleMenuItems();

  if (visibleItems.length === 0) {
    menuGrid.innerHTML = `<p class="empty-message">No dishes match this restaurant filter.</p>`;
    return;
  }

  menuGrid.innerHTML = visibleItems.map(item => `
    <article class="menu-card">
      <div class="menu-card-header">
        <span class="restaurant-badge">${escapeHTML(item.restaurantName)}</span>
        <span class="menu-price">$${item.price.toFixed(2)}</span>
      </div>
      <h3>${escapeHTML(item.name)}</h3>
      <p class="menu-desc">${escapeHTML(item.description)}</p>
      <button class="primary-btn order-btn" data-item-id="${escapeHTML(item.id)}">
        Order Now
      </button>
    </article>
  `).join("");

  menuGrid.querySelectorAll(".order-btn").forEach(button => {
    button.addEventListener("click", () => handleSingleOrder(button.dataset.itemId));
  });
}

async function loadMenu() {
  const response = await fetch(`${API_BASE}/api/food/menu`);
  if (!response.ok) {
    throw new Error("Could not load menu");
  }

  const data = await response.json();
  restaurants = data.restaurants || [];
  menuItems = data.items || [];

  if (data.limit && data.windowSeconds) {
    document.getElementById("policySummary").textContent =
      `Active policy: ${data.limit} orders per ${data.windowSeconds}s per restaurant & customer pair.`;
  }

  restaurantFilter.innerHTML = `
    <option value="all">All Restaurants</option>
    ${restaurants.map(r => `<option value="${escapeHTML(r.id)}">${escapeHTML(r.name)} (${escapeHTML(r.cuisine)})</option>`).join("")}
  `;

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
          No orders placed yet. Select a dish above to begin!
        </td>
      </tr>
    `;
    return;
  }

  orderLogs.innerHTML = orders.map(order => {
    const time = new Date(order.timestamp).toLocaleTimeString();
    const statusClass = order.allowed ? "status-allowed" : "status-blocked";
    const statusLabel = order.allowed ? "ACCEPTED" : "RATE_LIMITED";

    return `
      <tr>
        <td>${escapeHTML(time)}</td>
        <td><strong>${escapeHTML(order.orderId)}</strong></td>
        <td>${escapeHTML(order.customerId)}</td>
        <td>${escapeHTML(order.restaurantName)}</td>
        <td>${escapeHTML(order.itemName)} × ${order.quantity} ($${order.totalPrice.toFixed(2)})</td>
        <td>${escapeHTML(algorithmLabels[order.algorithm] || order.algorithm)}</td>
        <td>${order.remaining}</td>
        <td><span class="${statusClass}">${statusLabel}</span></td>
      </tr>
    `;
  }).join("");
}

async function placeOrder(itemId) {
  const customerId = getCustomerId();
  if (!customerId) {
    throw new Error("Please enter a Customer ID");
  }

  const response = await fetch(`${API_BASE}/api/food/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerId,
      itemId,
      quantity: getQuantity(),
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
      showFeedback(
        "allowed",
        `${data.message} — Remaining quota: ${data.remaining}`
      );
    } else {
      showFeedback("blocked", data.error);
    }
  } catch (error) {
    showFeedback("blocked", error.message);
  } finally {
    setBusy(false);
  }
}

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

restaurantFilter.addEventListener("change", renderMenu);

async function init() {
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
