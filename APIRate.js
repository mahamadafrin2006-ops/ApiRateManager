class FixedWindowCounter {
  constructor(limit, windowSeconds) {
    this.limit = limit;
    this.windowMs = windowSeconds * 1000;
    this.restaurants = new Map(); // restaurantId -> { windowStart, count }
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
    // restaurantId -> Map(timestamp -> count)
    this.history = new Map();
  }

  allowRequest(restaurantId, nowMs = Date.now()) {
    const windowStart = nowMs - this.windowMs;
    if (!this.history.has(restaurantId)) {
      this.history.set(restaurantId, new Map());
    }
    const timestamps = this.history.get(restaurantId);

    for (const [timestamp] of timestamps.entries()) {
      if (timestamp <= windowStart) {
        timestamps.delete(timestamp);
      }
    }

    let currentCount = 0;
    for (const count of timestamps.values()) {
      currentCount += count;
    }

    if (currentCount < this.limit) {
      const currentBucketCount = timestamps.get(nowMs) || 0;
      timestamps.set(nowMs, currentBucketCount + 1);
      return { allowed: true, remaining: this.limit - (currentCount + 1) };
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