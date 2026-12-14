import express from "express";

const RESTAURANTS = [
  {
    id: "spice-garden",
    name: "Spice Garden",
    cuisine: "Indian Kitchen"
  },
  {
    id: "urban-burger",
    name: "Urban Burger",
    cuisine: "Burgers & Fries"
  },
  {
    id: "sakura-sushi",
    name: "Sakura Sushi",
    cuisine: "Japanese Kitchen"
  }
];

const MENU_ITEMS = [
  {
    id: "butter-chicken",
    restaurantId: "spice-garden",
    restaurantName: "Spice Garden",
    name: "Butter Chicken Bowl",
    description: "Creamy tomato curry with basmati rice and warm naan.",
    price: 14.5
  },
  {
    id: "paneer-tikka",
    restaurantId: "spice-garden",
    restaurantName: "Spice Garden",
    name: "Paneer Tikka Wrap",
    description: "Char-grilled paneer, mint chutney, and pickled onions.",
    price: 11.0
  },
  {
    id: "smash-burger",
    restaurantId: "urban-burger",
    restaurantName: "Urban Burger",
    name: "Classic Smash Burger",
    description: "Double seared patty, aged cheddar, house sauce, brioche bun.",
    price: 12.0
  },
  {
    id: "truffle-fries",
    restaurantId: "urban-burger",
    restaurantName: "Urban Burger",
    name: "Truffle Parmesan Fries",
    description: "Crispy shoestring fries tossed with herbs and parmesan.",
    price: 6.5
  },
  {
    id: "salmon-roll",
    restaurantId: "sakura-sushi",
    restaurantName: "Sakura Sushi",
    name: "Spicy Salmon Roll",
    description: "Fresh Atlantic salmon, cucumber, avocado, and spicy mayo.",
    price: 13.5
  },
  {
    id: "tonkotsu-ramen",
    restaurantId: "sakura-sushi",
    restaurantName: "Sakura Sushi",
    name: "Tonkotsu Ramen",
    description: "Rich pork broth, chashu, soft-boiled egg, and scallions.",
    price: 15.0
  }
];

const MENU_BY_ID = new Map(MENU_ITEMS.map(item => [item.id, item]));
const FOOD_KEY_PREFIX = "food:";
const MAX_HISTORY = 200;

/**
 * Build the isolated rate-limit key for a restaurant and customer pair.
 */
function buildFoodRateKey(restaurantId, customerId) {
  return `${FOOD_KEY_PREFIX}${restaurantId}:${customerId}`;
}

/**
 * Remove food-demo keys from a limiter's internal Map without affecting dashboard keys.
 */
function deleteFoodKeys(limiter, algorithm, targetKey = null) {
  const store = algorithm === "token" ? limiter.buckets : limiter.restaurants;
  if (!store) return;

  if (targetKey) {
    store.delete(targetKey);
    return;
  }

  for (const key of Array.from(store.keys())) {
    if (key.startsWith(FOOD_KEY_PREFIX)) {
      store.delete(key);
    }
  }
}

/**
 * Create an Express router for the food-ordering rate-limiter demo.
 * Reuses the shared algorithm instances from server.js with isolated keys.
 */
export function createFoodRouter(algorithms, config = {}) {
  const router = express.Router();
  const orderHistory = [];
  let orderSequence = 1001;

  // Return available restaurants and menu items
  router.get("/menu", (req, res) => {
    res.json({
      limit: config.limit ?? null,
      windowSeconds: config.windowSeconds ?? null,
      restaurants: RESTAURANTS,
      items: MENU_ITEMS
    });
  });

  // Place a food order protected by the selected rate-limiting algorithm
  router.post("/order", (req, res) => {
    const { customerId, itemId, quantity = 1, algorithm } = req.body ?? {};

    const cleanCustomerId = typeof customerId === "string" ? customerId.trim() : "";
    if (!cleanCustomerId) {
      return res.status(400).json({ error: "customerId is required" });
    }

    if (!itemId || !MENU_BY_ID.has(itemId)) {
      return res.status(400).json({ error: "Valid itemId is required" });
    }

    if (!algorithm || !algorithms[algorithm]) {
      return res.status(400).json({
        error: "Invalid algorithm. Use fixed, sliding or token."
      });
    }

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1 || parsedQty > 20) {
      return res.status(400).json({
        error: "quantity must be an integer between 1 and 20"
      });
    }

    const item = MENU_BY_ID.get(itemId);
    const rateKey = buildFoodRateKey(item.restaurantId, cleanCustomerId);
    const result = algorithms[algorithm].allowRequest(rateKey);

    const record = {
      orderId: `ORD-${orderSequence++}`,
      timestamp: new Date().toISOString(),
      customerId: cleanCustomerId,
      restaurantId: item.restaurantId,
      restaurantName: item.restaurantName,
      itemId: item.id,
      itemName: item.name,
      quantity: parsedQty,
      totalPrice: Number((item.price * parsedQty).toFixed(2)),
      algorithm,
      status: result.allowed ? "ACCEPTED" : "RATE_LIMITED",
      allowed: result.allowed,
      remaining: result.remaining
    };

    orderHistory.unshift(record);
    if (orderHistory.length > MAX_HISTORY) {
      orderHistory.pop();
    }

    if (result.allowed) {
      return res.status(201).json({
        message: `Order ${record.orderId} accepted by ${item.restaurantName}`,
        order: record,
        remaining: result.remaining
      });
    }

    return res.status(429).json({
      error: `Rate limit exceeded for ${cleanCustomerId} at ${item.restaurantName}. Please wait and try again.`,
      order: record,
      remaining: 0
    });
  });

  // List recent food-order attempts (accepted and rate-limited)
  router.get("/orders", (req, res) => {
    const { customerId, restaurantId, algorithm } = req.query;

    let filtered = orderHistory;

    if (customerId) {
      filtered = filtered.filter(entry => entry.customerId === customerId);
    }
    if (restaurantId) {
      filtered = filtered.filter(entry => entry.restaurantId === restaurantId);
    }
    if (algorithm) {
      filtered = filtered.filter(entry => entry.algorithm === algorithm);
    }

    const accepted = filtered.filter(entry => entry.allowed).length;
    const rateLimited = filtered.length - accepted;

    res.json({
      summary: {
        total: filtered.length,
        accepted,
        rateLimited
      },
      orders: filtered
    });
  });

  // Reset food-demo orders and rate-limiter keys without touching dashboard state
  router.post("/reset", (req, res) => {
    const { customerId, restaurantId, algorithm } = req.body ?? {};
    const cleanCustomerId = typeof customerId === "string" ? customerId.trim() : "";

    if (algorithm && !algorithms[algorithm]) {
      return res.status(400).json({ error: "Invalid algorithm" });
    }

    const targetAlgos = algorithm ? [algorithm] : Object.keys(algorithms);

    for (const algo of targetAlgos) {
      if (cleanCustomerId && restaurantId) {
        deleteFoodKeys(
          algorithms[algo],
          algo,
          buildFoodRateKey(restaurantId, cleanCustomerId)
        );
      } else {
        deleteFoodKeys(algorithms[algo], algo);
      }
    }

    if (cleanCustomerId && restaurantId && algorithm) {
      for (let i = orderHistory.length - 1; i >= 0; i--) {
        const entry = orderHistory[i];
        if (
          entry.customerId === cleanCustomerId &&
          entry.restaurantId === restaurantId &&
          entry.algorithm === algorithm
        ) {
          orderHistory.splice(i, 1);
        }
      }
    } else {
      orderHistory.length = 0;
    }

    res.json({
      message: "Food demo state reset successfully"
    });
  });

  return router;
}
