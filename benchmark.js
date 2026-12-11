import { FixedWindowCounter, SlidingWindowCounter, TokenBucket } from './APIRate.js';
// 10-second window, limit 10 requests.
// 60 requests total: 30 just before boundary (9900ms) and 30 just after (10050ms).
const limit = 10;
const windowSeconds = 10;
const timestamps = [
  ...Array.from({ length: 30 }, () => 9900),
  ...Array.from({ length: 30 }, () => 10050),
];

const fw = new FixedWindowCounter(limit, windowSeconds);
const sw = new SlidingWindowCounter(limit, windowSeconds);
const tb = new TokenBucket(limit, 1);

const fwAllowed = timestamps.filter((t) => fw.allowRequest('rest_bench', t).allowed).length;
const swAllowed = timestamps.filter((t) => sw.allowRequest('rest_bench', t).allowed).length;
const tbAllowed = timestamps.filter((t) => tb.allowRequest('rest_bench', t).allowed).length;

const fwExcess = Math.max(0, fwAllowed - limit);
const swExcess = Math.max(0, swAllowed - limit);
const tbExcess = Math.max(0, tbAllowed - limit);
const fwOveragePct = (((fwAllowed - limit) / limit) * 100).toFixed(1);

console.log(`Total requests sent: ${timestamps.length}`);
console.log(`FixedWindowCounter   -> allowed: ${fwAllowed}, excess over ${limit}: ${fwExcess} (+${fwOveragePct}%)`);
console.log(`SlidingWindowCounter -> allowed: ${swAllowed}, excess over ${limit}: ${swExcess}`);
console.log(`TokenBucket          -> allowed: ${tbAllowed}, excess over ${limit}: ${tbExcess}`);

console.log("\nBenchmark validation:");

console.log(
  fwAllowed === 20 ? "PASS: Fixed Window" : "FAIL: Fixed Window"
);

console.log(
  swAllowed === 10 ? "PASS: Sliding Window" : "FAIL: Sliding Window"
);

console.log(
  tbAllowed === 10 ? "PASS: Token Bucket" : "FAIL: Token Bucket"
);