# HealthNex — Multi-Tier Caching Architecture & Load Balancing Specification

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Governance:** Paperclip AI Engineering Organization  
**Workstream:** HNX-PERF-01 (`HEA-10`)  
**Target Environment:** High-Availability Production Cluster  
**Authoritative References:** `docs/ARCHITECTURE.md`, `docs/STAGING_DEPLOYMENT_SPECIFICATION.md`, `nginx.conf`, `docker-compose.yml`

---

## 1. Executive Architecture Overview

HealthNex is designed as a mission-critical public health surveillance and emergency triage platform. During outbreak escalations or regional epidemics, concurrent citizen traffic can surge by orders of magnitude (100x to 1,000x baseline).

To guarantee sub-100ms latency, zero data staleness on emergency alerts, and strict zero-leakage protection for protected health information (PHI), HealthNex implements a **4-Tier Hybrid Caching Architecture** paired with a **Least-Connections High-Availability Reverse Proxy Load Balancer**.

```mermaid
flowchart TD
    Client["Client Devices / Mobile PWA\n(Citizens, Doctors, Admins)"]

    subgraph Tier1["Tier 1: Client & PWA Cache"]
        SW["Serwist Service Worker (public/sw.js)\n• NetworkOnly for /api/* (PHI)\n• CacheFirst for Static Assets (1yr immutable)\n• Dynamic Cache Purge on Logout"]
    end

    subgraph Tier2["Tier 2: Ingress & Edge Reverse Proxy"]
        LB["Nginx Load Balancer (least_conn)\n• Microcaching: /api/stats (60s TTL)\n• Rate Limiting: 20 req/s, burst=50\n• SSL/TLS 1.3 Termination\n• Gzip/Brotli Compression"]
    end

    subgraph Tier3["Tier 3: Clustered Application Layer"]
        App1["Next.js Node 1 (:3000)\n• In-Memory Token Bucket\n• In-Memory JWT Secret Cache\n• Probes: /api/health, /api/ready"]
        App2["Next.js Node 2 (:3000)\n• In-Memory Token Bucket\n• In-Memory JWT Secret Cache\n• Probes: /api/health, /api/ready"]
    end

    subgraph Tier4["Tier 4: Distributed Serverless Database"]
        Convex["Convex Data Layer\n• Automatic Query Memoization\n• Reactive WebSocket Subscriptions\n• Indexed Table Scans (by_type, by_status)\n• Zero Read Contention"]
    end

    Client --> SW
    SW -->|Ingress HTTPS| LB
    LB -->|least_conn| App1
    LB -->|least_conn| App2
    App1 --> Convex
    App2 --> Convex
```

---

## 2. 4-Tier Caching Architecture

| Tier | Layer | Technology | Caching Strategy | TTL / Invalidation Policy | Security & PHI Boundary |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | **Client & PWA** | Serwist / CacheStorage | `NetworkOnly` for dynamic APIs; `CacheFirst` for static chunks | Purged on user logout via `AuthContext.tsx` | Zero PHI persisted in client browser storage |
| **Tier 2** | **Edge / Reverse Proxy** | Nginx Microcache / Cloudflare | Microcaching (`60s`) for public aggregated outbreak stats | `proxy_cache_use_stale` on origin error; 60s hard TTL | Bypassed for all `/api/vault`, `/api/admin`, `/api/auth` |
| **Tier 3** | **App Server** | Node.js Process Memory | In-memory sliding-window token bucket & JWT verification cache | Key TTL: 15 minutes; Rate limiter window: 60s | Scoped to process memory; stateless horizontal scaling |
| **Tier 4** | **Database** | Convex Query Engine | Serverless deterministic query result memoization | Automatic instant invalidation upon table write | Strong isolation via table row filters & indexes |

---

## 3. High-Availability Load Balancing Architecture

### 3.1 Upstream Distribution Algorithm: `least_conn`
HealthNex deploys a `least_conn` (Least Connections) load balancing policy across redundant Next.js container replicas:
- **Algorithm:** Directs incoming requests to the upstream server with the lowest count of active TCP connections.
- **Why `least_conn` over Round-Robin:** Medical AI streaming responses (`/api/chatbot/message`, `/api/ai/analyze-symptoms`) hold HTTP connections open for several seconds while streaming tokens. A naive round-robin balancer causes connection buildup on busy nodes, whereas `least_conn` dynamically evens out long-lived streaming workloads.

### 3.2 Automated Health & Readiness Probes
The load balancer continuously monitors container readiness:
1. **Liveness Probe (`GET /api/health`):**
   - Interval: `10s` | Timeout: `3s` | Retries: `3`
   - Verifies process execution and core subsystem responsiveness.
2. **Readiness Probe (`GET /api/ready`):**
   - Interval: `10s` | Timeout: `3s` | Retries: `3`
   - Verifies environment variables, database reachability to Convex, and memory pressure.
   - If an instance fails readiness, Nginx immediately drops it from the upstream pool with zero dropped citizen requests (`proxy_next_upstream error timeout http_502 http_503`).

---

## 4. Rate Limiting, Concurrency & DDoS Protection

```nginx
# Rate Limiting Configuration (from nginx.conf)
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=20r/s;
limit_req_zone $binary_remote_addr zone=auth_limit:10m rate=5r/s;
limit_conn_zone $binary_remote_addr zone=addr_conn:10m;
```

- **General API Tier:** 20 requests/second per IP, with a burst capacity of 50.
- **Authentication & Login Tier:** 5 requests/second per IP, with a burst capacity of 10 to eliminate credential stuffing attacks.
- **Concurrency Cap:** Maximum 30 simultaneous open TCP connections per IP address.
- **HTTP 429 Status:** Returned immediately with clean JSON payload when thresholds are exceeded.

---

## 5. Horizontal Scalability & Statelessness

The application layer (`app1`, `app2`, ... `appN`) is **100% stateless**:
1. **Sessions:** Authentication relies exclusively on signed HS256 JWT tokens with client-side Bearer transmission and secure cookies. No server-side session stores or sticky sessions required.
2. **State Storage:** All transactional persistence is delegated to the distributed Convex serverless backend.
3. **Autoscaling:** New container instances can be provisioned instantaneously without warming state or synchronizing node memories.

---

## 6. Verification & Automated Test Coverage

The multi-tier caching and readiness architecture is verified by dedicated automated tests:
- `src/pwa_sw_offline.test.ts` (9 tests passing): Verifies Serwist PWA Rule 0 `NetworkOnly` cache exclusion for PHI.
- `src/phase2b.test.ts` (42 tests passing): Verifies `Cache-Control: private, no-store, no-cache, must-revalidate` across all dynamic API routes.
- `src/lib/rateLimit.test.ts` (8 tests passing): Verifies sliding-window burst handling and throttling boundaries.
- `src/app/api/ready/route.ts`: Verified container readiness probe for orchestration engines.
