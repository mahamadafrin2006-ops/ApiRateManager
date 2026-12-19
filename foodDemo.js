import express from "express";

const RESTAURANTS = [
  {
    id: "dakshin-delights",
    name: "Dakshin Delights",
    cuisine: "South Indian"
  },
  {
    id: "punjabi-zaika",
    name: "Punjabi Zaika",
    cuisine: "North Indian"
  },
  {
    id: "nizams-biryani",
    name: "Nizam's Biryani House",
    cuisine: "Biryani"
  },
  {
    id: "chai-chaat-corner",
    name: "Chai & Chaat Corner",
    cuisine: "Snacks and Beverages"
  }
];

const MENU_ITEMS = [
  // South Indian
  {
    id: "masala-dosa",
    restaurantId: "dakshin-delights",
    restaurantName: "Dakshin Delights",
    category: "South Indian",
    name: "Masala Dosa",
    description: "Crispy golden rice crepe filled with spiced potato masala, coconut chutney, and hot sambar.",
    price: 80,
    isVeg: true,
    featured: true,
    rating: 4.8,
    prepTime: "15-20 mins",
    image: "images/food/masala-dosa.jpg"
  },
  {
    id: "idli-sambar",
    restaurantId: "dakshin-delights",
    restaurantName: "Dakshin Delights",
    category: "South Indian",
    name: "Idli Sambar",
    description: "Soft steamed rice cakes served with aromatic lentil sambar and fresh coconut chutney.",
    price: 50,
    isVeg: true,
    featured: false,
    rating: 4.6,
    prepTime: "10-15 mins",
    image: "images/food/idli-sambar.jpg"
  },
  {
    id: "medu-vada",
    restaurantId: "dakshin-delights",
    restaurantName: "Dakshin Delights",
    category: "South Indian",
    name: "Medu Vada",
    description: "Crispy golden lentil fritters with curry leaves, served piping hot with chutney and sambar.",
    price: 45,
    isVeg: true,
    featured: false,
    rating: 4.5,
    prepTime: "12-18 mins",
    image: "images/food/medu-vada.jpg"
  },
  {
    id: "veg-meals",
    restaurantId: "dakshin-delights",
    restaurantName: "Dakshin Delights",
    category: "South Indian",
    name: "Veg Meals",
    description: "Traditional South Indian thali with steamed rice, sambar, rasam, poriyal, curd, papad, and sweet.",
    price: 120,
    isVeg: true,
    featured: true,
    rating: 4.7,
    prepTime: "20-25 mins",
    image: "images/food/veg-meals.jpg"
  },
  // North Indian
  {
    id: "paneer-butter-masala",
    restaurantId: "punjabi-zaika",
    restaurantName: "Punjabi Zaika",
    category: "North Indian",
    name: "Paneer Butter Masala",
    description: "Soft cottage cheese cubes simmered in rich velvety tomato-butter gravy finished with fresh cream.",
    price: 160,
    isVeg: true,
    featured: true,
    rating: 4.9,
    prepTime: "20-25 mins",
    image: "images/food/paneer-butter-masala.jpg"
  },
  {
    id: "chole-bhature",
    restaurantId: "punjabi-zaika",
    restaurantName: "Punjabi Zaika",
    category: "North Indian",
    name: "Chole Bhature",
    description: "Two fluffy golden bhature paired with slow-spiced Amritsari chickpea curry and pickled onions.",
    price: 100,
    isVeg: true,
    featured: true,
    rating: 4.7,
    prepTime: "15-22 mins",
    image: "images/food/chole-bhature.jpg"
  },
  {
    id: "butter-naan",
    restaurantId: "punjabi-zaika",
    restaurantName: "Punjabi Zaika",
    category: "North Indian",
    name: "Butter Naan",
    description: "Hand-stretched tandoor flatbread brushed generously with melted butter and fresh coriander.",
    price: 40,
    isVeg: true,
    featured: false,
    rating: 4.6,
    prepTime: "10-15 mins",
    image: "images/food/butter-naan.jpg"
  },
  {
    id: "dal-makhani",
    restaurantId: "punjabi-zaika",
    restaurantName: "Punjabi Zaika",
    category: "North Indian",
    name: "Dal Makhani",
    description: "Slow-simmered black lentils cooked overnight with butter, aromatic spices, and cream swirl.",
    price: 140,
    isVeg: true,
    featured: false,
    rating: 4.8,
    prepTime: "20-25 mins",
    image: "images/food/dal-makhani.jpg"
  },
  // Biryani
  {
    id: "hyderabadi-chicken-biryani",
    restaurantId: "nizams-biryani",
    restaurantName: "Nizam's Biryani House",
    category: "Biryani",
    name: "Hyderabadi Chicken Biryani",
    description: "Saffron-infused dum basmati rice layered with spiced tender chicken, crispy onions, mint, and raita.",
    price: 180,
    isVeg: false,
    featured: true,
    rating: 4.9,
    prepTime: "25-30 mins",
    image: "images/food/hyderabadi-chicken-biryani.jpg"
  },
  {
    id: "veg-biryani",
    restaurantId: "nizams-biryani",
    restaurantName: "Nizam's Biryani House",
    category: "Biryani",
    name: "Veg Biryani",
    description: "Fragrant basmati rice dum-cooked with garden vegetables, paneer, cashews, mint, and cooling raita.",
    price: 130,
    isVeg: true,
    featured: false,
    rating: 4.6,
    prepTime: "20-25 mins",
    image: "images/food/veg-biryani.jpg"
  },
  {
    id: "egg-biryani",
    restaurantId: "nizams-biryani",
    restaurantName: "Nizam's Biryani House",
    category: "Biryani",
    name: "Egg Biryani",
    description: "Aromatic Hyderabadi biryani topped with golden masala-roasted eggs, saffron rice, and raita.",
    price: 150,
    isVeg: false,
    isEgg: true,
    featured: false,
    rating: 4.7,
    prepTime: "20-28 mins",
    image: "images/food/egg-biryani.jpg"
  },
  // Snacks and Beverages
  {
    id: "samosa",
    restaurantId: "chai-chaat-corner",
    restaurantName: "Chai & Chaat Corner",
    category: "Snacks and Beverages",
    name: "Samosa",
    description: "Crispy flaky pastry filled with spiced potato and green peas, served with mint and tamarind chutneys.",
    price: 25,
    isVeg: true,
    featured: false,
    rating: 4.7,
    prepTime: "10-12 mins",
    image: "images/food/samosa.jpg"
  },
  {
    id: "pav-bhaji",
    restaurantId: "chai-chaat-corner",
    restaurantName: "Chai & Chaat Corner",
    category: "Snacks and Beverages",
    name: "Pav Bhaji",
    description: "Mumbai-style buttered spiced vegetable mash served with toasted pav rolls, onions, and lemon.",
    price: 90,
    isVeg: true,
    featured: true,
    rating: 4.8,
    prepTime: "15-20 mins",
    image: "images/food/pav-bhaji.jpg"
  },
  {
    id: "mango-lassi",
    restaurantId: "chai-chaat-corner",
    restaurantName: "Chai & Chaat Corner",
    category: "Snacks and Beverages",
    name: "Mango Lassi",
    description: "Chilled thick Alphonso mango yogurt smoothie garnished with saffron strands and pistachios.",
    price: 60,
    isVeg: true,
    featured: true,
    rating: 4.8,
    prepTime: "5-10 mins",
    image: "images/food/mango-lassi.jpg"
  },
  {
    id: "masala-chai",
    restaurantId: "chai-chaat-corner",
    restaurantName: "Chai & Chaat Corner",
    category: "Snacks and Beverages",
    name: "Masala Chai",
    description: "Traditional kulhad spiced milk tea brewed fresh with ginger, cardamom, cinnamon, and Assam tea.",
    price: 20,
    isVeg: true,
    featured: false,
    rating: 4.9,
    prepTime: "5-8 mins",
    image: "images/food/masala-chai.jpg"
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
      currency: "INR",
      currencySymbol: "₹",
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
