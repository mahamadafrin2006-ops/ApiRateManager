class FixedWindowCounter {
  constructor(limit, windowSeconds) {
    this.limit = limit;
    this.windowMs = windowSeconds * 1000;
    this.restaurants = new Map(); //  restaurantId -> { windowStart, count }
  }

  allowRequest(restaurantId, nowMs = Date.now()) {
    const windowStart = Math.floor(nowMs / this.windowMs) * this.windowMs;
    let state = this.restaurants.get(restaurantId);

    if (!state || state.windowStart !== windowStart) {
      state = { windowStart, count: 0 };
      this.restaurants.set(restaurantId, state);
    }

    if (state.count < this.limit) {
      state.count += 1;
      return { allowed: true, remaining: this.limit - state.count };
    }

    return { allowed: false, remaining: 0 };
  }
}

class SlidingWindowCounter {
  constructor(limit, windowSeconds) {
    this.limit = limit;
    this.windowMs = windowSeconds * 1000;

    // restaurantId -> { previousCount, currentCount, windowStart }
    this.restaurants = new Map();
  }

  allowRequest(restaurantId, nowMs = Date.now()) {
    const windowStart =
      Math.floor(nowMs / this.windowMs) * this.windowMs;

    let state = this.restaurants.get(restaurantId);

    if (!state) {
      state = {
        previousCount: 0,
        currentCount: 0,
        windowStart
      };

      this.restaurants.set(restaurantId, state);
    }

    const elapsed = nowMs - state.windowStart;

    if (elapsed >= this.windowMs) {
      if (elapsed >= 2 * this.windowMs) {
        state.previousCount = 0;
      } else {
        state.previousCount = state.currentCount;
      }

      state.currentCount = 0;
      state.windowStart = windowStart;
    }

    const elapsedFraction =
      (nowMs - state.windowStart) / this.windowMs;

    const estimatedCount =
      state.previousCount * (1 - elapsedFraction) +
      state.currentCount;

    // Check the estimated count AFTER adding the next request.
    if (estimatedCount + 1 <= this.limit) {
      state.currentCount++;

      const updatedEstimate =
        state.previousCount * (1 - elapsedFraction) +
        state.currentCount;

      return {
        allowed: true,
        remaining: Math.max(
          0,
          Math.floor(this.limit - updatedEstimate)
        )
      };
    }

    return { allowed: false, remaining: 0 };
  }
}

class TokenBucket {
  constructor(capacity, refillRatePerSecond) {
    this.capacity = capacity;
    this.refillRate = refillRatePerSecond;
    this.buckets = new Map(); // restaurantId -> { tokens, lastRefill }
  }

  allowRequest(restaurantId, nowMs = Date.now()) {
    if (!this.buckets.has(restaurantId)) {
      this.buckets.set(restaurantId, { tokens: this.capacity, lastRefill: nowMs });
    }
    const bucket = this.buckets.get(restaurantId);

    const elapsedSeconds = (nowMs - bucket.lastRefill) / 1000;
    const addedTokens = elapsedSeconds * this.refillRate;

    bucket.tokens = Math.min(this.capacity, bucket.tokens + addedTokens);
    bucket.lastRefill = nowMs;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      return { allowed: true, remaining: Math.floor(bucket.tokens) };
    }

    return { allowed: false, remaining: 0 };
  }
}

export { FixedWindowCounter, SlidingWindowCounter, TokenBucket };
