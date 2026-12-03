<div align="center">

<img src="frontend/public/favicon.svg" alt="Nine Wards Logo" width="110" height="110" />

<h1>Nine Wards: Finance Simulator</h1>

<p><strong>Master real-world banking, debt compounding, and urban economics in a 20-round turn-based strategy game across nine living wards.</strong></p>

<p>
  <a href="https://ninewards.duckdns.org"><img src="https://img.shields.io/badge/PLAY_LIVE-NINEWARDS.DUCKDNS.ORG-1E6E55?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Play Live" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/LICENSE-MIT-144A39?style=for-the-badge" alt="MIT License" /></a>
</p>

</div>

---

<div align="center">
  <img src="docs/demo.gif" alt="Nine Wards Gameplay Demo" />
</div>

Nine Wards is a full-stack, turn-based personal finance strategy game built with **FastAPI**, **SQLModel**, **PostgreSQL 16**, **React + TypeScript**, and deployed on **AWS EC2** behind **Nginx + Let's Encrypt HTTPS** with **GitHub Actions CI/CD**.

Players choose a financial persona (*Fresh Graduate*, *Freelancer*, *Debt Survivor*, or *Family*), navigate a 9×9 city divided into nine 3×3 economic districts (*Bank, Market, Office, University, Residential, City Center, Hospital, Investment, Slums*) over 20 rounds without dice luck, and compete against AI personas to finish with the strongest balance sheet.

> **Note on Live Site Latency:** If turn actions feel slightly slower than a local app (~200 ms per click), it is due to **geographic network distance**, not backend compute. Measured with `curl -w`, the FastAPI + Nginx backend responds in **~3 ms**, while the remaining ~200 ms is round-trip time (RTT) to the free-tier AWS EC2 host in **Sydney (`ap-southeast-2`)**. Migrating the VPC to **Singapore (`ap-southeast-1`)** and offloading static assets to a global CDN are scheduled in the next infrastructure milestone.

---

## Architecture

```text
Browser (React + TypeScript + Tailwind CSS)
   │  HTTPS (Port 443 · Let's Encrypt / Certbot)
   ▼
Nginx Reverse Proxy (AWS EC2 · Ubuntu)
   ├── /      ──► Static React SPA (/var/www/ninewards · try_files fallback)
   └── /api/  ──► FastAPI + Uvicorn (Docker container · 127.0.0.1:8000)
                        │
                        ▼
                  PostgreSQL 16 (Docker container · 127.0.0.1:5432 · named volume)
```

---

## Key Engineering Highlights

### Backend & Financial Engine (`app/`)
- **Two-Phase Turn State Machine:** Splits movement + tile event resolution (`POST /games/{id}/actions`) from end-of-turn settlement (`POST /games/{id}/advance` — income, 2% compounding debt interest, bankruptcy checks, AI bot turns, and win conditions) so players read each financial lesson before settling.
- **Deterministic Procedural Board & Fog-of-War:** Seeded 9×9 district grid with 70 district-specific financial events, 5-round tile replenishment (excluding occupied tiles), and server-side fog-of-war masking (`Chebyshev distance <= 1`).
- **Outer Loop Economy & Concurrency Safety:** Persistent wallet, persona store (`POST /store/purchase`), and match-completion reward bridge protected by `Idempotency-Key` replay caching (`IdempotencyRecord`) and PostgreSQL row-level locking (`SELECT ... FOR UPDATE`).
- **Authentication & Security:** `HttpOnly; SameSite=Lax` JWT access & refresh cookies (`/auth/login`, `/auth/refresh`, `/auth/logout`), `bcrypt` password hashing, strict Pydantic password validation, `slowapi` rate limiting, and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`).

### Frontend (`frontend/`)
- **Interactive 3D & 2D Tabletop Board:** Isometric CSS-3D terraced skyline with handcrafted district monuments, parabolic leap animations, unobstructed auto-orbit AI camera, and a draw.io-style pan/zoom 2D flat mode.
- **Mandatory First-Play Interactive Tour:** Guided 8-step playable sandbox synced to `PATCH /user/me/tutorial`.

### Testing & DevOps (`tests/`, `.github/workflows/ci.yml`)
- **Automated `pytest` Suite:** Integration tests against PostgreSQL 16 covering auth/cookies, wallet transfers & idempotency, store purchases, movement/landmark guards, financials, and authorization.
- **CI/CD Pipeline:** GitHub Actions runs `pytest` against a clean PostgreSQL 16 service container, builds and pushes immutable Docker images to **GitHub Container Registry (GHCR)**, and auto-deploys to EC2 via SSH + `systemd` on merges to `main`.

---

## Local Development

### Prerequisites
- Python 3.12+ with [`uv`](https://docs.astral.sh/uv/)
- Node.js 20+
- Docker & Docker Compose

### 1. Backend & PostgreSQL

Copy the example environment file first:
```bash
cp .env.example .env   # fill in local DB & JWT values
```

**Option A — FastAPI locally + PostgreSQL in Docker (Recommended for dev):**
Set `DATABASE_URL` in `.env` with `localhost` as the host (`postgresql://postgres:your_password_here@localhost:5432/finance-sim-db`), then run:
```bash
docker compose up -d db
uv sync
uv run --env-file .env uvicorn app.main:app --reload
```

**Option B — Full Docker Compose (FastAPI + PostgreSQL both in Docker):**
Set `DATABASE_URL` in `.env` with `db` (the Compose service name) as the host (`postgresql://postgres:your_password_here@db:5432/finance-sim-db`), then run:
```bash
docker compose up --build
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Run Tests
```bash
uv run --env-file .env python -m pytest
```

---

## Infrastructure Roadmap
- [x] FastAPI + SQLModel + PostgreSQL 16 REST API & Game Engine
- [x] Docker + GHCR + GitHub Actions CI/CD + `systemd` on AWS EC2
- [x] Nginx Same-Origin Reverse Proxy + Let's Encrypt HTTPS (`ninewards.duckdns.org`)
- [ ] Custom VPC (Singapore `ap-southeast-1`) + Nginx `http2`/`gzip` tuning
- [ ] AWS IAM Least-Privilege, Secrets Manager & SES Email Verification
- [ ] ECS Fargate Migration + Global Edge CDN (CloudFront / Cloudflare Pages)
- [ ] Terraform IaC & CloudWatch Observability