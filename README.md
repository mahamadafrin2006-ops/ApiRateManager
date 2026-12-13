# API Rate Manager

## 1. Project Overview

API Rate Manager is a project designed to control the number of requests a client can send to an API within a specified time period.

It helps prevent excessive API requests, server overload and unfair usage of resources.

The project implements and compares three rate-limiting algorithms:
- Fixed Window Counter
- Sliding Window Counter
- Token Bucket

## 2. Problem Statement

When multiple clients send requests to an API continuously, the server may become overloaded. This can affect performance and availability.

API Rate Manager controls incoming requests by allowing only a limited number of requests within a specified time period and blocking excess requests.

## 3. Technologies Used

- HTML – Dashboard structure
- CSS – Dashboard styling
- JavaScript – Frontend functionality
- Node.js – Backend runtime
- Express.js – API development
- CORS – Communication between frontend and backend

## 4. Rate-Limiting Algorithms

### 4.1 Fixed Window Counter

This algorithm divides time into fixed intervals. It allows a maximum number of requests in each interval.

**Advantage:** Simple and easy to implement.

**Limitation:** May allow a sudden burst of requests around the boundary between two windows.

### 4.2 Sliding Window Counter

This algorithm considers requests across a moving time window instead of using only fixed intervals.

**Advantage:** Provides smoother request control and reduces boundary-related bursts.

**Limitation:** Requires additional tracking and calculation.

### 4.3 Token Bucket

This algorithm maintains a bucket of tokens. Each request consumes one token. Tokens are added back at a fixed rate.

**Advantage:** Allows controlled bursts while maintaining an average request rate.

**Limitation:** Requires token-bucket state management.

## 5. Backend Implementation

The backend is developed using Node.js and Express.js.

**Configuration:**
- Request limit: 5
- Time window: 10 seconds
- Port: 3000 by default

### API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Checks server availability |
| GET | /api/config | Returns configuration |
| POST | /api/request | Processes client requests |
| GET | /api/stats | Retrieves request statistics |
| POST | /api/reset | Resets client statistics and limiter state |

## 6. Frontend Dashboard

The dashboard provides an interface to interact with the backend.

Features include:
- Selection of three rate-limiting algorithms.
- Client name input.
- Single request testing.
- 50-request burst testing.
- Live ALLOWED and BLOCKED request logs.
- Total, allowed and blocked request statistics.
- Success-rate calculation.
- Benchmark comparison of all three algorithms.
### Dashboard Screenshot

![API Rate Manager Dashboard](dashboard.png)

## 7. Benchmark Results

### Dashboard 50-Request Comparison

| Algorithm | Allowed | Blocked |
|---|---:|---:|
| Fixed Window | 5 | 45 |
| Sliding Window | 5 | 45 |
| Token Bucket | 5 | 45 |

Each algorithm was reset before its 50-request test.

These results represent a quick burst test with the configured limit of 5 requests per 10 seconds. They do not establish that all three algorithms have identical performance.

### Boundary Testing

The separate boundary experiment in `benchmark.js` uses a 10-second window, a limit of 10 and 60 requests around a window boundary.

The expected results coded in that experiment are:

| Algorithm | Expected allowed requests |
|---|---:|
| Fixed Window | 20 |
| Sliding Window | 10 |
| Token Bucket | 10 |

These are expected results in the benchmark code, not a substitute for recording an actual execution result.

## 8. Installation and Execution

### Step 1: Clone the repository

```bash
git clone https://github.com/mahamadafrin2006-ops/ApiRateManager.git
```

### Step 2: Open the project folder

```bash
cd ApiRateManager
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Start the backend

```bash
npm start
```

The backend runs on port 3000 by default.

### Step 5: Open the frontend

Open `index.html` using the VS Code Live Server extension.

## 9. Advantages

- Prevents excessive API requests.
- Protects server resources.
- Supports multiple rate-limiting algorithms.
- Provides real-time request statistics.
- Makes algorithm comparison easier through a dashboard.

## 10. Conclusion

API Rate Manager demonstrates how different rate-limiting algorithms control incoming API requests.

The project combines backend request processing, algorithm implementations and a frontend dashboard to test and compare rate-limiting behaviour.

It helps demonstrate the importance of controlling API traffic and selecting suitable rate-limiting techniques.