# Finance Simulator: Zero-to-Production Runbook

This document is an exhaustive, chronological reproduction manual for the **Finance Simulator** backend and infrastructure. It documents every single command, configuration file, AWS console step, Linux hardening action, and architectural code snippet required to build, test, containerize, and deploy the application from scratch to a live AWS EC2 production environment.

---

## Table of Contents
1. [Phase 1: Local Development & Backend Foundations](#phase-1-local-development--backend-foundations)
   - [1.1 Package Management & Environment Setup](#11-package-management--environment-setup)
     - [1.1A: The Bare-Metal Beginner Baseline (Standard `venv` & `requirements.txt`)](#11a-the-bare-metal-beginner-baseline-standard-venv--requirementstxt)
     - [1.1B: The Production Migration (Modern PEP 621 `pyproject.toml` & `uv.lock`)](#11b-the-production-migration-modern-pep-621-pyprojecttoml--uvlock)
   - [1.2 Project Scaffolding & N-Tier Architecture](#12-project-scaffolding--n-tier-architecture)
   - [1.3 Database Setup & Connection Management](#13-database-setup--connection-management)
   - [1.4 Schemas, Models & CRUD Lifecycle](#14-schemas-models--crud-lifecycle)
   - [1.5 Authentication, Bcrypt & JWT Security](#15-authentication-bcrypt--jwt-security)
   - [1.6 Security Headers, CORS & Rate Limiting (`slowapi`)](#16-security-headers-cors--rate-limiting-slowapi)
   - [1.7 Financial Idempotency Layer](#17-financial-idempotency-layer)
   - [1.8 Automated Testing Suite (`pytest`)](#18-automated-testing-suite-pytest)
     - [1.8A: Beginner Pytest Execution](#18a-beginner-pytest-execution)
     - [1.8B: Production Hermetic Test Execution (Module Mode & Environment Injection)](#18b-production-hermetic-test-execution-module-mode--environment-injection)
2. [Phase 2: Local Containerization & Docker Compose](#phase-2-local-containerization--docker-compose)
   - [2.1 Dockerfile Containerization](#21-dockerfile-containerization)
     - [2.1A: The Bare-Metal Beginner Baseline (Single-Stage `pip` Dockerfile)](#21a-the-bare-metal-beginner-baseline-single-stage-pip-dockerfile)
     - [2.1B: The Production Multi-Stage Optimization (`uv` Binary Extraction & Layer Caching)](#21b-the-production-multi-stage-optimization-uv-binary-extraction--layer-caching)
   - [2.2 Multi-Container Local Orchestration (`docker-compose.yml`)](#22-multi-container-local-orchestration-docker-composeyml)
3. [Phase 3: Automated CI Pipeline (GitHub Actions & GHCR)](#phase-3-automated-ci-pipeline-github-actions--ghcr)
   - [3.1 GitHub Actions Workflow (`.github/workflows/ci.yml`)](#31-github-actions-workflow-githubworkflowsciyml)
   - [3.2 GitHub Container Registry (GHCR) Package Permissions](#32-github-container-registry-ghcr-package-permissions)
   - [3.3 Continuous Deployment (CD) Secrets Configuration](#33-continuous-deployment-cd-secrets-configuration)
4. [Phase 4: AWS Cloud Infrastructure Provisioning](#phase-4-aws-cloud-infrastructure-provisioning)
   - [4.1 Account Governance & Zero-Spend Budget Alarms](#41-account-governance--zero-spend-budget-alarms)
   - [4.2 Amazon EC2 Virtual Server Provisioning](#42-amazon-ec2-virtual-server-provisioning)
   - [4.3 Security Group Network Firewall Rules](#43-security-group-network-firewall-rules)
5. [Phase 5: Linux Host Hardening & Production Runtime](#phase-5-linux-host-hardening--production-runtime)
   - [5.1 SSH Key Hygiene & Connection](#51-ssh-key-hygiene--connection)
   - [5.2 Host Firewall Hardening (`ufw`)](#52-host-firewall-hardening-ufw)
   - [5.3 SSH Daemon Security Audit (`sshd -T`)](#53-ssh-daemon-security-audit-sshd--t)
   - [5.4 Container Runtime Installation (Docker on EC2)](#54-container-runtime-installation-docker-on-ec2)
   - [5.5 Production Database Deployment & Loopback Isolation](#55-production-database-deployment--loopback-isolation)
6. [Phase 6: Production Daemonization & Ingress Reverse Proxy](#phase-6-production-daemonization--ingress-reverse-proxy)
   - [6.1 Systemd Service Unit File (`finance-sim.service`)](#61-systemd-service-unit-file-finance-simservice)
   - [6.2 Service Lifecycle & Journald Auditing](#62-service-lifecycle--journald-auditing)
   - [6.3 Nginx Reverse Proxy Installation & Port 80 Ingress](#63-nginx-reverse-proxy-installation--port-80-ingress)
   - [6.4 Zero-Downtime Hot Reloading & Production Verification](#64-zero-downtime-hot-reloading--production-verification)
   - [6.5 Dynamic DNS Domain Configuration (DuckDNS)](#65-dynamic-dns-domain-configuration-duckdns)
   - [6.6 Automated SSL/TLS Encryption (Certbot & Let's Encrypt)](#66-automated-ssltls-encryption-certbot--lets-encrypt)
     - [6.6A: Initial Domain Provisioning (`assaycoin.duckdns.org`)](#66a-initial-domain-provisioning-assaycoinduckdnsorg)
     - [6.6B: Production Domain Migration (`assaycoin.duckdns.org` → `ninewards.duckdns.org`)](#66b-production-domain-migration-assaycoinduckdnsorg--ninewardsduckdnsorg)
   - [6.7 Production Host Maintenance: Log Rotation & Docker Log Capping](#67-production-host-maintenance-log-rotation--docker-log-capping)
   - [6.8 Cold Reboot Survivability Verification](#68-cold-reboot-survivability-verification)
7. [Appendix: Troubleshooting & Edge-Case Playbook](#appendix-troubleshooting--edge-case-playbook)

---

## Phase 1: Local Development & Backend Foundations

### 1.1 Package Management & Environment Setup

#### 1.1A: The Bare-Metal Beginner Baseline (Standard `venv` & `requirements.txt`)
When starting the project in Week 1, we established the application using standard Python tooling:

```bash
# 1. Create a traditional Python virtual environment
python3 -m venv .venv

# 2. Activate the virtual environment in the current shell session
source .venv/bin/activate
```

We declared initial project dependencies in a flat `requirements.txt` file:
```text
fastapi
uvicorn[standard]
sqlmodel
psycopg2-binary
bcrypt
pyjwt
pydantic[email]
slowapi
pytest
httpx
```

Installed dependencies via standard pip:
```bash
pip install -r requirements.txt
```

Launched the development server:
```bash
uvicorn app.main:app --reload
```

*Operational Pain Points of Baseline:*
- **No Deterministic Lockfile:** `requirements.txt` does not pin sub-dependencies or record cryptographic hashes. Re-running `pip install` on another machine or months later can introduce breaking sub-package versions.
- **Slow Installation:** Standard `pip` installs packages sequentially and compiles wheels slowly without global caching.
- **Environment Boundary Issues:** Developers frequently forget to run `source .venv/bin/activate`, causing global system package pollution or `ModuleNotFoundError`.
- **Environment Variable Friction:** Injecting `.env` files required either manual export commands or third-party packages like `python-dotenv`.

---

#### 1.1B: The Production Migration (Modern PEP 621 `pyproject.toml` & `uv.lock`)
In Week 3 (Milestone 3), we upgraded the entire dependency infrastructure to Astral's `uv` for ultra-fast, deterministic packaging and PEP 621 compliance:

```bash
# 1. Initialize a minimal PEP 621 pyproject.toml in the repository root
uv init --bare

# 2. Create the local virtual environment managed by uv
uv venv

# 3. Add core production runtime dependencies
uv add fastapi sqlmodel psycopg2-binary bcrypt pyjwt "pydantic[email]" slowapi uvicorn

# 4. Add development and testing dependencies to an isolated dev group
uv add --dev pytest httpx

# 5. Lock the complete dependency tree with deterministic hashes into uv.lock
uv lock

# 6. Synchronize the virtual environment precisely with the lockfile
uv sync
```

Running the local development server with automatic virtual environment resolution and native `.env` injection:
```bash
# uv run detects .venv automatically and injects .env at the process level
uv run --env-file .env uvicorn app.main:app --reload
```

*Operational Advantages of the Migration:*
- **Deterministic Parity:** `uv.lock` guarantees that developer machines, CI runners, and production Docker builds run byte-for-byte identical packages.
- **Speed:** `uv` is written in Rust and resolves/installs dependencies 10–100× faster than `pip`.
- **Clean Execution:** `uv run` eliminates the need to remember `source .venv/bin/activate`.
- **Native Environment Loading:** `--env-file .env` injects variables directly into the OS process environment without needing `python-dotenv`.

### 1.2 Project Scaffolding & N-Tier Architecture
We structure the project using strict separation of concerns across presentation, validation, business logic, and data layers:

```bash
mkdir -p app/core app/models app/schemas app/services app/routers tests
touch app/__init__.py app/main.py pytest.ini .env
```

Directory structure:
```text
├── app/
│   ├── core/         # Cross-cutting: DB engine, security, limiter, exceptions
│   ├── models/       # SQLModel database tables
│   ├── schemas/      # Pydantic request/response payload contracts
│   ├── services/     # Pure business logic and database orchestration
│   ├── routers/      # Thin FastAPI route controllers
│   └── main.py       # Application factory, middlewares, and route inclusion
├── tests/            # Hermetic test suites and fixtures
├── Dockerfile        # Production multi-stage container build
├── docker-compose.yml# Local multi-container environment
└── pyproject.toml    # Dependency declarations and project metadata
```

### 1.3 Database Setup & Connection Management
File: `app/core/database.py`
Manages the SQLAlchemy/SQLModel database engine, session yielding for dependency injection, and initial schema generation.

```python
import os
from sqlmodel import create_engine, Session, SQLModel

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL, echo=True)

def get_session():
    with Session(engine) as session:
        yield session

def init_db():
    import app.models  # Central manifest import: guarantees all models register before DDL execution
    SQLModel.metadata.create_all(engine)
```

#### The Central Model Manifest
File: `app/models/__init__.py`
Guarantees all relational models are loaded into `SQLModel.metadata` to prevent `NoReferencedTableError` on foreign keys during `create_all()`:
```python
from app.models.account import AccountTable
from app.models.wallet import WalletTable
from app.models.idempotency import IdempotencyRecord
from app.models.game_session import GameSession
from app.models.player import Player
from app.models.inventory_persona import InventoryPersona
from app.models.banks import BankTable
```

### 1.4 Schemas, Models & CRUD Lifecycle

#### Database Model
File: `app/models/account.py`
Represents the physical PostgreSQL table.
```python
from sqlmodel import SQLModel, Field

class AccountTable(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str
    email: str
    age: int
    hashed_password: str
```

#### Pydantic Schemas
File: `app/schemas/account.py`
Enforces input validation and prevents sensitive data (passwords) from leaking in responses.
```python
from pydantic import BaseModel, EmailStr

class AccountBase(BaseModel):
    username: str
    email: EmailStr
    age: int

class AccountCreate(AccountBase):
    password: str

class AccountResponse(AccountBase):
    id: int

class AccountUpdate(BaseModel):
    username: str | None = None
    email: EmailStr | None = None
    age: int | None = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
```

#### Service Layer (Business Logic)
File: `app/services/account.py`
Handles password hashing and SQLModel persistence.
```python
from sqlmodel import Session
from app.schemas.account import AccountCreate
from app.models.account import AccountTable
from app.core.security import hash_password

def create_account(session: Session, payload: AccountCreate) -> AccountTable:
    hashed = hash_password(payload.password)
    db_account = AccountTable(
        username=payload.username,
        email=payload.email,
        age=payload.age,
        hashed_password=hashed
    )
    session.add(db_account)
    session.commit()
    session.refresh(db_account)
    return db_account
```

#### Thin Router (Presentation)
File: `app/routers/account.py`
Validates request payloads and maps responses.
```python
from fastapi import APIRouter, Depends, status
from sqlmodel import Session
from app.core.database import get_session
from app.schemas.account import AccountCreate, AccountResponse
from app.services.account import create_account

router = APIRouter(tags=["Accounts"])

@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def register_account(payload: AccountCreate, session: Session = Depends(get_session)):
    return create_account(session, payload)
```

### 1.5 Authentication, Bcrypt & JWT Security
File: `app/core/security.py`
Implements native bcrypt password hashing, stateless JWT generation, and FastAPI dependency injection (`get_current_user`).

```python
import os
import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session
from app.core.database import get_session
from app.models.account import AccountTable

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def hash_password(password: str) -> str:
    pwd_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme), session: Session = Depends(get_session)) -> AccountTable:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        decoded_jwt = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        account_id: str | None = decoded_jwt.get("sub")
        if account_id is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception

    user = session.get(AccountTable, int(account_id))
    if user is None:
        raise credentials_exception
    return user
```

### 1.6 Security Headers, CORS & Rate Limiting (`slowapi`)

#### Limiter Initialization
File: `app/core/limiter.py`
```python
from slowapi.util import get_remote_address
from slowapi import Limiter

limiter = Limiter(key_func=get_remote_address)
```

#### Application Middleware Factory
File: `app/main.py`
Mounts CORS with strict origins, security headers, rate limiting, and exception handlers.
```python
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from app.core.database import init_db
from app.core.limiter import limiter
from app.core.exception import AppError
from app.routers.account import router as account_router
from app.routers.auth import router as auth_router
from app.routers.wallet import router as wallet_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(lifespan=lifespan)

# Rate Limiter State
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS Policy
origins = ["http://localhost:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["POST", "GET", "PATCH", "DELETE"],
    allow_headers=["Idempotency-Key", "Authorization", "Content-Type"],
)

# HTTP Defense-in-Depth Security Headers
@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

@app.get("/")
def health_check():
    return {"status": "okay"}

@app.exception_handler(AppError)
def app_error_handler(request: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

app.include_router(account_router, prefix="/user")
app.include_router(auth_router)
app.include_router(wallet_router, prefix="/wallet")
```

### 1.7 Financial Idempotency Layer
File: `app/models/idempotency.py`
Prevents duplicate financial executions (e.g., duplicate bank transfers) by storing response state per unique client key.

```python
from datetime import datetime, timezone
from sqlalchemy import Text
from sqlmodel import SQLModel, Field

class IdempotencyRecord(SQLModel, table=True):
    key: str = Field(primary_key=True)
    account_id: int = Field(foreign_key="accounttable.id")
    status_code: int = Field(ge=100, le=599)
    response_body: str = Field(sa_type=Text)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
```

### 1.8 Automated Testing Suite (`pytest`)

#### Configuration
File: `pytest.ini`
Configures python path discovery so imports resolve cleanly.
```ini
[pytest]
pythonpath = .
```

#### Test Harness & Hermetic Database Fixtures
File: `tests/conftest.py`
Initializes test tables, seeds initial accounts, runs tests, and rolls back/drops schemas on teardown.
```python
import pytest
from sqlmodel import SQLModel, Session
from app.core.database import init_db, engine
from app.models.account import AccountTable
from app.schemas.account import AccountCreate
from app.services.account import create_account

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    init_db()
    with Session(engine) as session:
        if not session.get(AccountTable, 1):
            create_account(session, AccountCreate(
                username="test_1_account", email="test_1_account@gmail.com", age=21, password="password"
            ))
        if not session.get(AccountTable, 2):
            create_account(session, AccountCreate(
                username="test_2_account", email="test_2_account@gmail.com", age=21, password="password"
            ))
    yield
    SQLModel.metadata.drop_all(engine)
```

#### 1.8A: Beginner Pytest Execution
Initially in Week 1, tests were run using standard activated pytest:
```bash
source .venv/bin/activate
pytest
```
*Operational Pain Points of Baseline:*
- Running bare `pytest` frequently throws `ModuleNotFoundError: No module named 'app'` because pytest does not automatically prepend the current working directory to `sys.path`.
- Tests fail to connect to PostgreSQL if `.env` variables (`DATABASE_URL`, `SECRET_KEY`) are not explicitly exported in the current shell session.

#### 1.8B: Production Hermetic Test Execution (Module Mode & Environment Injection)
Upgraded in Week 2/3 to guarantee hermetic execution across local terminals and GitHub Actions CI:
```bash
# -m runs pytest as an imported module, forcing the repository root into sys.path
# --env-file injects test database connection strings directly from .env
uv run --env-file .env python -m pytest -v
```

---

## Phase 2: Local Containerization & Docker Compose

### 2.1 Dockerfile Containerization

#### 2.1A: The Bare-Metal Beginner Baseline (Single-Stage `pip` Dockerfile)
In Week 1 and early Week 2, we built the container image using standard single-stage `pip` installation:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

# Copy dependency list and install via pip
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

*Operational Pain Points of Baseline:*
- **Slow Build Times:** Any change to dependencies triggers a full sequential `pip` wheel compilation and network download.
- **Cache Invalidation:** Because `requirements.txt` lacks pinned transitive hashes, Docker cannot guarantee hermetic caching.
- **Bloated Layer Footprint:** `pip` caches, setup tools, and temporary build artifacts remain baked into the final image layer.

---

#### 2.1B: The Production Multi-Stage Optimization (`uv` Binary Extraction & Layer Caching)
In Week 3 (Milestone 3), we completely refactored `Dockerfile` using multi-stage binary extraction and strict layer caching:

File: `Dockerfile`
```dockerfile
FROM python:3.12-slim

WORKDIR /app 

# 1. Extract pre-compiled uv binary from Astral's official image
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1

# 2. Dependency layer caching: install production dependencies only
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-install-project --no-dev
ENV PATH="/app/.venv/bin:$PATH"

# 3. Application layer: copy source code
COPY . .

# 4. Ingress command
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

*Operational Advantages of the Migration:*
- **Sub-Second Rebuilds:** Because dependencies are installed in an isolated layer using `uv.lock`, editing application source code in `app/` invalidates only step 3 (`COPY . .`). Rebuilding the image takes **< 1 second**.
- **Bytecode Pre-Compilation:** `ENV UV_COMPILE_BYTECODE=1` pre-compiles all `.py` files into `.pyc` during the Docker build stage, drastically reducing container startup time.
- **Production Leanness:** `--no-dev` ensures `pytest`, `httpx`, and testing tools are excluded from the shipping production artifact.

### 2.2 Multi-Container Local Orchestration (`docker-compose.yml`)
File: `docker-compose.yml`
Coordinates the backend API container alongside PostgreSQL with persistent volume mounts.

```yaml
name: finance-simulator

services:
  db:
    image: postgres:16
    container_name: postgres-dev
    ports:
      - "5432:5432"
    volumes:
      - vessel:/var/lib/postgresql/data
    env_file:
      - .env

  backend:
    build: .
    ports:
      - "8000:8000"
    depends_on:
      - db
    env_file:
      - .env

volumes:
  vessel:
```

#### Essential Docker CLI Commands
```bash
# Boot the entire stack in the background with forced image rebuild
docker compose up -d --build

# Follow backend application logs in real time
docker compose logs -f backend

# Wipe containers and delete the database volume (clean reset)
docker compose down -v
```

---

## Phase 3: Automated CI Pipeline (GitHub Actions & GHCR)

### 3.1 GitHub Actions Workflow (`.github/workflows/ci.yml`)
Runs tests on every push/PR against a real PostgreSQL 16 service container. Upon test success, builds and publishes an immutable container image to GitHub Container Registry (`ghcr.io`).

```yaml
on:
  push:
    branches: [main, "start/**"]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: finance-sim-db
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: verynicepassword
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    env:
      DATABASE_URL: postgresql://postgres:verynicepassword@localhost:5432/finance-sim-db
      SECRET_KEY: "YmlyZHNzcGVha3Jlc3VsdGV2ZW50dWFsbHlmdXJuaXR1cmVodW5ncnlyZXNwZWN0c2k="
      ALGORITHM: "HS256"
      ACCESS_TOKEN_EXPIRE_MINUTES: 30

    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Install uv
        uses: astral-sh/setup-uv@v5

      - name: Set up Python
        run: uv python install 3.12

      - name: Install dependencies
        run: uv sync --frozen

      - name: Run Pytest Suite
        run: uv run python -m pytest

  build-and-push:
    needs: test
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - name: Check out code
        uses: actions/checkout@v4

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and Push Docker Image
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ghcr.io/${{ github.repository }}:latest

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - name: Deploy to EC2 via SSH
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.EC2_HOST }}
          username: ${{ secrets.EC2_USER }}
          key: ${{ secrets.EC2_SSH_KEY }}
          script: |
            docker pull ghcr.io/${{ github.repository }}:latest
            sudo systemctl restart finance-sim
```

### 3.2 GitHub Container Registry (GHCR) Package Permissions
By default, newly pushed packages in GHCR are set to **Private**, causing `docker pull` on external servers to fail with `unauthorized`.
1. Navigate to your GitHub Profile $\to$ **Packages** tab.
2. Select the `project-alpha` package.
3. Open **Package settings**.
4. Scroll to the **Danger Zone** at the bottom.
5. Click **Change visibility** $\to$ select **Public** $\to$ confirm with repository name.
*(Alternatively, generate a GitHub Personal Access Token with `read:packages` scope and run `docker login ghcr.io` on the server).*

### 3.3 Continuous Deployment (CD) Secrets Configuration
To enable the GitHub Actions runner to connect securely to the target EC2 instance without hardcoding credentials into version control:

1. Navigate to the GitHub repository $\to$ **Settings** $\to$ **Secrets and variables** $\to$ **Actions**.
2. Under **Repository secrets**, register the following three secrets:
   - `EC2_HOST`: The target server address (`assaycoin.duckdns.org` or public IPv4).
   - `EC2_USER`: The unprivileged remote SSH username (`ubuntu`).
   - `EC2_SSH_KEY`: The complete private RSA key (`cat ~/.ssh/finance-sim-key.pem`), including the header and footer boundaries.

---

## Phase 4: AWS Cloud Infrastructure Provisioning

### 4.1 Account Governance & Zero-Spend Budget Alarms
1. Sign up for AWS using AWS Builder ID.
2. Create an administrative **IAM User** with MFA enabled; cease using the Root account for daily operations.
3. Navigate to **AWS Budgets** in the Billing Console.
4. Create a **Zero-Spend Budget**:
   - Budget amount: `$0.01` (or Free Tier limit).
   - Threshold: `100% of budgeted amount` (or 85% forecasted).
   - Add your personal email for proactive email alerts to prevent runaway cloud charges.

### 4.2 Amazon EC2 Virtual Server Provisioning
1. Region: **Sydney (`ap-southeast-2`)**.
2. Service: **EC2** $\to$ **Launch Instance**.
3. Name: `finance-sim-ec2`.
4. OS / AMI: **Ubuntu Server 24.04 or 26.04 LTS (HVM), SSD Volume Type** (64-bit x86).
5. Instance Type: **`t3.micro`** (1 vCPU, 1 GiB RAM — Free Tier eligible).
6. Storage: **8 GiB gp3 General Purpose SSD**.
7. Key Pair:
   - Select **Create new key pair**.
   - Name: `finance-sim-key`.
   - Key pair type: **RSA**.
   - Private key format: **`.pem`** (for OpenSSH).
   - Save file locally to `~/.ssh/finance-sim-key.pem`.

### 4.3 Security Group Network Firewall Rules
Configure the Virtual Private Cloud (VPC) Security Group with three strict ingress rules:
- **Rule 1 (SSH):** Type: `SSH`, Port: `22`
  - *Beginner Baseline (Manual Setup):* Source: **`My IP`** (restricted to developer's local ISP address during initial configuration).
  - *Continuous Deployment Upgrade:* Source: **`Anywhere-IPv4` (`0.0.0.0/0`)** (permits ephemeral GitHub Actions runners to connect and execute automated deployment scripts, secured cryptographically by `passwordauthentication no` and RSA private key).
- **Rule 2 (HTTP):** Type: `HTTP`, Port: `80`, Source: **`0.0.0.0/0`** (public web traffic and ACME domain challenges).
- **Rule 3 (HTTPS):** Type: `HTTPS`, Port: `443`, Source: **`0.0.0.0/0`** (encrypted public SSL/TLS traffic).
*(Outbound rules remain default: Allow all traffic).*

---

## Phase 5: Linux Host Hardening & Production Runtime

### 5.1 SSH Key Hygiene & Connection
On your local machine:
```bash
# 1. Enforce strict octal permissions (owner read-only)
chmod 400 ~/.ssh/finance-sim-key.pem

# 2. Connect to the EC2 instance via its public IPv4 address
ssh -i ~/.ssh/finance-sim-key.pem ubuntu@<EC2-PUBLIC-IP>
```

### 5.2 Host Firewall Hardening (`ufw`)
Execute directly inside the EC2 instance terminal:
```bash
# 1. Set default defense-in-depth posture: reject inbound, allow outbound
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 2. Explicitly whitelist vital services
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 3. Activate the firewall
sudo ufw enable

# 4. Verify rules
sudo ufw status verbose
```

### 5.3 SSH Daemon Security Audit (`sshd -T`)
Audit the running OpenSSH server configuration to guarantee password authentication is disabled:
```bash
sudo sshd -T | grep -E 'passwordauthentication|permitrootlogin'
```
*Expected secure output:*
```text
passwordauthentication no
permitrootlogin prohibit-password
```

### 5.4 Container Runtime Installation (Docker on EC2)
```bash
# 1. Update OS package repositories and upgrade existing packages
sudo apt update && sudo apt upgrade -y

# 2. Install Docker runtime
sudo apt install -y docker.io

# 3. Enable and start Docker daemon as a background service
sudo systemctl enable --now docker

# 4. Add the 'ubuntu' user to the 'docker' group to avoid needing 'sudo' for docker commands
sudo usermod -aG docker ubuntu

# 5. Activate group changes in current shell session
newgrp docker
```

### 5.5 Production Database Deployment & Loopback Isolation
Deploy PostgreSQL 16 with a persistent named Docker volume, strictly binding its listening port to the local loopback interface (`127.0.0.1:5432`) so external internet traffic cannot reach the database socket:

```bash
# 1. Create independent storage volume
docker volume create postgres_data

# 2. Run isolated production PostgreSQL container
docker run -d \
  --name postgres-prod \
  --restart always \
  -e POSTGRES_USER=roam \
  -e POSTGRES_PASSWORD=supersecretpassword \
  -e POSTGRES_DB=finance_sim \
  -v postgres_data:/var/lib/postgresql/data \
  -p 127.0.0.1:5432:5432 \
  postgres:16

# 3. Pull our application image from GHCR
docker pull ghcr.io/roam-cmd/project-alpha:latest
```

---

## Phase 6: Production Daemonization & Ingress Reverse Proxy

### 6.1 Systemd Service Unit File (`finance-sim.service`)
To ensure our application automatically starts on boot, recovers from crashes, and streams structured logs into `journald`, we author a dedicated `systemd` unit file.

Use a non-interactive Heredoc to avoid terminal rendering errors:
```bash
cat << 'EOF' | sudo tee /etc/systemd/system/finance-sim.service
[Unit]
Description=Finance Simulator API Container
After=docker.service
Requires=docker.service

[Service]
TimeoutStartSec=0
Restart=always
RestartSec=5
ExecStartPre=-/usr/bin/docker stop finance-sim-api
ExecStartPre=-/usr/bin/docker rm finance-sim-api
ExecStart=/usr/bin/docker run --name finance-sim-api \
  --network host \
  -e DATABASE_URL=postgresql://roam:supersecretpassword@127.0.0.1:5432/finance_sim \
  -e SECRET_KEY=YmlyZHNzcGVha3Jlc3VsdGV2ZW50dWFsbHlmdXJuaXR1cmVodW5ncnlyZXNwZWN0c2k= \
  -e ALGORITHM=HS256 \
  -e ACCESS_TOKEN_EXPIRE_MINUTES=60 \
  ghcr.io/roam-cmd/project-alpha:latest
ExecStop=/usr/bin/docker stop finance-sim-api

[Install]
WantedBy=multi-user.target
EOF
```

### 6.2 Service Lifecycle & Journald Auditing
```bash
# 1. Inform systemd of the new unit file
sudo systemctl daemon-reload

# 2. Enable service on system boot and start it immediately
sudo systemctl enable --now finance-sim

# 3. Inspect live operational status
sudo systemctl status finance-sim

# 4. Read recent application startup logs without terminal pager locking
journalctl -u finance-sim -n 25 --no-pager

# 5. Probe loopback endpoint to verify application is responding
curl -I http://localhost:8000/docs
```
*Expected curl output: `HTTP/1.1 200 OK` with custom security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).*

### 6.3 Nginx Reverse Proxy Installation & Port 80 Ingress
Nginx acts as our public ingress router, listening on privileged Port 80 and forwarding requests to our application on Port 8000.

```bash
# 1. Install Nginx
sudo apt install -y nginx
```

Edit `/etc/nginx/sites-available/default` using `sudo nano /etc/nginx/sites-available/default` or heredoc, configuring the `location /` reverse proxy block:

```nginx
server {
    listen 80 default_server;
    listen [::]:80 default_server;

    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 6.4 Zero-Downtime Hot Reloading & Production Verification
```bash
# 1. Test configuration syntax (MANDATORY safety step)
sudo nginx -t

# 2. Hot-reload Nginx workers gracefully via SIGHUP (zero downtime)
sudo systemctl reload nginx

# 3. Inspect real-time access logs
sudo tail -f /var/log/nginx/access.log
```

#### Final Ingress Verification
Open your browser and navigate to:
```text
http://<EC2-PUBLIC-IP>/docs
```
You will see the interactive **FastAPI Swagger UI** loading seamlessly on standard HTTP Port 80.

### 6.5 Dynamic DNS Domain Configuration (DuckDNS)
Let's Encrypt and Certbot require a fully qualified domain name (FQDN) to validate domain ownership and issue cryptographic SSL/TLS certificates; certificates cannot be issued directly to raw IP addresses or AWS default compute hostnames.

1. Authenticate with DuckDNS using GitHub OAuth at `https://www.duckdns.org`.
2. Reserve a custom subdomain (e.g., `assaycoin`).
3. Set the target IPv4 record to the EC2 Public IP address.
4. Update the IP record and verify DNS resolution:
   ```bash
   # From local machine or browser, verify domain resolves to the application
   curl -I http://assaycoin.duckdns.org
   ```
   *Expected response: `HTTP/1.1 200 OK` from FastAPI through Nginx on Port 80.*

### 6.6 Automated SSL/TLS Encryption (Certbot & Let's Encrypt)

#### 6.6A: Initial Domain Provisioning (`assaycoin.duckdns.org`)
Once the domain is resolving, we provision an official, trusted TLS/SSL certificate using Certbot to terminate HTTPS on Port 443 with automated HTTP-to-HTTPS redirection.

1. Configure Nginx virtual host with the exact domain name:
   In `/etc/nginx/sites-available/default`:
   ```nginx
   server_name assaycoin.duckdns.org;
   ```

2. Test syntax and reload Nginx:
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

3. Install Certbot and the Python 3 Nginx integration plugin:
   ```bash
   sudo apt update
   sudo apt install -y certbot python3-certbot-nginx
   ```

4. Request and install the certificate automatically:
   ```bash
   sudo certbot --nginx -d assaycoin.duckdns.org
   ```
   - Provide an administrative email address for renewal notices.
   - Accept terms of service (`Y`).
   - Certbot completes the HTTP-01 challenge, downloads certificates to `/etc/letsencrypt/live/assaycoin.duckdns.org/`, injects SSL directives into Nginx, and sets up 301 redirection from Port 80 to 443.

5. Verify background renewal timers:
   ```bash
   systemctl list-timers | grep certbot
   sudo certbot renew --dry-run
   ```

6. Production Verification:
   Navigate to:
   ```text
   https://assaycoin.duckdns.org/docs
   ```
   Verify that:
   - The browser displays the secure lock icon.
   - Any access to `http://assaycoin.duckdns.org` automatically redirects (HTTP 301) to `https://assaycoin.duckdns.org`.

#### 6.6B: Production Domain Migration (`assaycoin.duckdns.org` → `ninewards.duckdns.org`)
When rebranding the project from **Assay Coin** to **Nine Wards**, migrating the DuckDNS domain requires resetting the Nginx virtual host to a clean Port 80 block before issuing the new certificate so no dangling `# managed by Certbot` references to the old `.pem` files remain after cleanup.

1. **Register & Verify New DuckDNS Subdomain:**
   - On `https://www.duckdns.org`, create the `ninewards` subdomain pointing to the EC2 public IPv4 address.
   - Confirm DNS resolution before invoking Certbot:
     ```bash
     curl -I http://ninewards.duckdns.org
     ```

2. **Reset `/etc/nginx/sites-available/default` to a Clean Port 80 Block (on EC2):**
   ```bash
   ssh -i <your-key.pem> ubuntu@<your-ec2-ip>
   sudo nano /etc/nginx/sites-available/default
   ```
   Replace the old Certbot-managed blocks with a clean Port 80 reverse proxy targeting `ninewards.duckdns.org`:
   ```nginx
   server {
       listen 80;
       listen [::]:80;

       server_name ninewards.duckdns.org;

       location / {
           proxy_pass http://127.0.0.1:8000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

3. **Validate Syntax & Hot-Reload Nginx:**
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

4. **Provision Fresh TLS/SSL Certificate for the New Domain:**
   ```bash
   sudo certbot --nginx -d ninewards.duckdns.org
   ```
   - Certbot completes the HTTP-01 challenge, stores the new certificate in `/etc/letsencrypt/live/ninewards.duckdns.org/`, and injects fresh Port 443 SSL + HTTP→HTTPS 301 redirect directives into `/etc/nginx/sites-available/default`.

5. **Delete Legacy Certificate & Verify Renewal Timer:**
   Once `https://ninewards.duckdns.org/docs` loads with a valid TLS padlock, remove the retired certificate so automated renewal timers do not fail on the old subdomain:
   ```bash
   sudo certbot delete --cert-name assaycoin.duckdns.org
   sudo certbot renew --dry-run
   ```
   *Expected output:* `Congratulations, all simulated renewals succeeded: /etc/letsencrypt/live/ninewards.duckdns.org/fullchain.pem (success)`.

6. **Update Downstream Config & Secrets:**
   - Update `EC2_HOST` in GitHub Actions Secrets (if set to the domain name).
   - Update `VITE_API_URL` for frontend builds and any CORS `allow_origins` in the EC2 backend `.env`.

### 6.7 Production Host Maintenance: Log Rotation & Docker Log Capping
To prevent unbounded log files from exhausting the root EBS volume (`ENOSPC: no space left on device`):

1. **Verify Nginx Logrotate Configuration:**
   Inspect `/etc/logrotate.d/nginx`:
   ```bash
   cat /etc/logrotate.d/nginx
   sudo logrotate -d /etc/logrotate.d/nginx
   ```
   *Rotates access and error logs daily, compresses with gzip, and retains 14 rotations.*

2. **Configure Global Docker Container Log Capping:**
   By default, Docker JSON logs are unconstrained. Cap container logs globally at 10 MB per file with 3 rotations (30 MB maximum per container):
   ```bash
   cat << 'EOF' | sudo tee /etc/docker/daemon.json
   {
     "log-driver": "json-file",
     "log-opts": {
       "max-size": "10m",
       "max-file": "3"
     }
   }
   EOF

   # Reload Docker daemon to apply configuration
   sudo systemctl reload docker
   ```

### 6.8 Cold Reboot Survivability Verification
To ensure high availability and disaster recovery across unannounced cloud hypervisor maintenance or VM restarts:

1. **Trigger Cold Reboot:**
   ```bash
   sudo reboot
   ```
2. **Post-Boot Verification:**
   After 60 seconds, reconnect via SSH and verify that all daemons and containers automatically self-healed:
   ```bash
   docker ps
   sudo systemctl status finance-sim
   ```
   *Expected state: `postgres-prod` is Up (managed by Docker restart policy `always`), and `finance-sim-api` is Up (supervised by systemd unit `finance-sim.service`).*
3. **Ingress Check:**
   Navigate to `https://assaycoin.duckdns.org/docs` in the browser and verify that FastAPI Swagger UI immediately serves on HTTPS with zero manual intervention.

---

## Phase 7: Finance Simulator Game Engine (Milestone 4)

### 7.1 Game State Models & Schema Drift Alignment
1. **Enums (`app/models/enums.py`):** Define `(str, Enum)` classes for `PersonaTypes` (`fresh_graduate`, `family`, `freelancer`, `debt_survivor`), `GameStatus` (`pending`, `active`, `completed`, `abandoned`), and all 9 `DistrictTypes`.
2. **Inner Loop Tables:**
   - `app/models/game_session.py` (`GameSession`): `status`, `current_round`, `max_rounds`, `current_player_index`, plain `winner_id: int | None` (avoiding circular FK DDL deadlocks).
   - `app/models/player.py` (`Player`): `game_id` (FK $\to$ `gamesession.id`), `account_id: int | None` (FK $\to$ `accounttable.id`, `None` for AI bots), `x`, `y`, `cash`, `debt`, `net_worth`, `persona`, `bankrupt`, `income_bonus`.
   - `app/models/inventory_persona.py` (`InventoryPersona`): `account_id`, `persona`, `UniqueConstraint("account_id", "persona")`. Auto-seeded with `FRESH_GRADUATE` atomically during `create_account()` via `session.flush()`.
3. **Central Model Manifest (`app/models/__init__.py`):** Export every SQLModel table class and run `import app.models` inside `init_db()` (`app/core/database.py`) before `SQLModel.metadata.create_all(engine)` to prevent `NoReferencedTableError`.
4. **Local PostgreSQL Schema Update (When Adding New Columns like `income_bonus`):**
   Because `create_all()` does not alter existing tables, apply schema additions to an existing local database with:
   ```sql
   ALTER TABLE player ADD COLUMN income_bonus FLOAT NOT NULL DEFAULT 0.0;
   ```

### 7.2 Polymorphic Pydantic Event Schemas (`app/schemas/game.py`)
- Define `ExplanationPanel` (`title`, `concept`, `lesson`, `actionable_takeaway`) and `BaseTileEvent` (`description`, `cash_delta`, `debt_delta`, `income_delta`, `explanation`).
- Subclass with `Literal[...]` discriminators: `BankLoanEvent`, `MarketExpenseEvent`, `ResidentialRentEvent`, `UniversityEvent`.
- Bundle into an $O(1)$ discriminated union: `TileEvent = Annotated[Union[...], Field(discriminator="event_type")]`.
- Define `Tile` (`district`, `x`, `y`, `is_landmark`, `has_event`, `event_type`), `GameCreate`, `GameSessionResponse` (including `winner_id: int | None = None`), `PlayerActionRequest`, and `PlayerActionResponse`.

### 7.3 Procedural Seeded Board, Events Catalog & Two-Phase Turn Engine (`app/services/events.py`, `app/services/game.py`, `app/routers/game.py`)
- **Events Module (`app/services/events.py`):** Houses `DISTRICT_LAYOUT`, `DISTRICT_EVENT_POOLS` (all 9 districts: Market, Bank, Residential, University, City Center, Office, Slums, Hospital, Investment), and `resolve_tile_event()` with persona passives (`FRESH_GRADUATE` discounted upskill, `FREELANCER` 2× hustle/bonus, `FAMILY` Child Tax Credit, `DEBT_SURVIVOR` Slums payday immunity).
- **Seeded Board Generator (`generate_board(seed: int)`):** Uses `rng = random.Random(game.id)` to deterministically mark center tiles (`x % 3 == 1 and y % 3 == 1`) as unsteppable landmarks and distribute 2–4 events from `DISTRICT_EVENT_POOLS` across each 3×3 district's 8 perimeter tiles.
- **Game Lifecycle Endpoints (mounted in `app/main.py` with `prefix="/games", tags=["Games"]`):**
  1. `POST /games/` — Validates persona ownership (`InventoryPersona`), creates `GameSession` + host + bots atomically with `session.flush()`, commits, re-fetches `players` (avoiding `expire_on_commit` empty `{}` serialization), and returns `GameSessionResponse`.
  2. `GET /games/{game_id}` — Fetches session + players + deterministic seeded board; unpacks via `**current_game.model_dump()`.
  3. `POST /games/{game_id}/actions` — Validates active status, turn ownership (`active_player.account_id == current_user.id`), Chebyshev distance $1 \le \max(|\Delta x|, |\Delta y|) \le 2$, and landmark obstacle; updates position, resolves `TileEvent` by `destination_tile.event_type`, applies `cash_delta`, `debt_delta`, `income_delta`, and recalculates `net_worth`.
  4. `POST /games/{game_id}/advance` — Executes in **Compute $\to$ Derive $\to$ Evaluate $\to$ Transition** order for the active player, checks win conditions (`check_win_conditions`), then loops through any consecutive AI bot turns (`run_bot_helper`) automatically until control returns to a human player or the match reaches `COMPLETED`.
- **Frontend CORS (`app/main.py`):** Add local Vite origin (`http://localhost:5173` / `http://localhost:5175`) to `origins` in `CORSMiddleware`.

### 7.4 Automated Game Engine Pytest Suite (`tests/conftest.py` & `tests/test_game.py`)
1. **Disable Rate Limiting for Pytest (`tests/conftest.py`):**
   Import `limiter` from `app.core.limiter` and set `limiter.enabled = False` inside the session-scoped `setup_database()` fixture so rapid test requests do not trigger `429 Too Many Requests`.
2. **Write Integration Tests (`tests/test_game.py`):**
   Cover `POST /games` happy path + unowned persona (`403`), `POST /games/{id}/actions` movement/landmark guards (`400`) + valid moves (`200`), `POST /games/{id}/advance` dynamic `before`/`after` financial assertions (`200`), and outsider authorization (`403`).
3. **Run Full Pytest Suite Locally:**
   ```bash
   set -a && source .env && set +a && uv run python -m pytest
   ```

---

## Phase 8: Same-Origin React Frontend Deployment on EC2 Nginx (Milestone 5)

### 8.1 Prepare Static Web Root & Backup Nginx Config (On EC2)
1. **Verify Backend Container & Database Schema:**
   ```bash
   docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Image}}"
   docker logs --tail 30 finance-sim-api
   docker exec -it postgres-prod sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d accounttable" -c "\d gamesession"'
   ```
2. **Create Static Directory & Ownership:**
   ```bash
   sudo mkdir -p /var/www/ninewards
   sudo chown -R ubuntu:www-data /var/www/ninewards
   ```
3. **Backup Active Nginx Site Config:**
   ```bash
   sudo cp /etc/nginx/sites-available/default /etc/nginx/sites-available/default.bak
   ```

### 8.2 Configure Same-Origin Split Routing in Nginx (`/etc/nginx/sites-available/default`)
Inside the existing Certbot-managed `listen 443 ssl` `server { ... }` block for `ninewards.duckdns.org`, replace the single `location /` proxy block with:
```nginx
    root /var/www/ninewards;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
```
*(The trailing `/` on `proxy_pass http://127.0.0.1:8000/;` strips `/api/` before forwarding to FastAPI; `try_files` serves `/index.html` for React Router deep links and hard reloads.)*

Validate syntax and hot-reload Nginx:
```bash
sudo nginx -t && sudo systemctl reload nginx
```

### 8.3 Build & Sync `frontend/dist/` to EC2 (From Local Machine)
1. **Build with Same-Origin `/api` Base URL:**
   ```bash
   cd frontend
   VITE_API_URL=/api npm run build
   ```
2. **Sync Static Assets to EC2:**
   ```bash
   rsync -avz --delete -e "ssh -i <your-ec2-key.pem>" dist/ ubuntu@ninewards.duckdns.org:/var/www/ninewards/
   ```
3. **Verify Live Endpoints:**
   - API health through Nginx: `curl -i https://ninewards.duckdns.org/api/` $\to$ `HTTP/1.1 200 OK` `{"status":"okay"}`
   - Frontend SPA: open `https://ninewards.duckdns.org`, sign in, and hard-reload (`Ctrl+Shift+R`) inside `/lobby`.

---

## Appendix: Troubleshooting & Edge-Case Playbook

| Symptom / Error | Root Cause | Solution |
|---|---|---|
| `ncurses: cannot initialize terminal type ($TERM="xterm-kitty"); exiting` | SSH forwards Kitty/Alacritty terminal identifier that remote cloud Ubuntu lacks in `/usr/share/terminfo/`. | Run `export TERM=xterm-256color` in your remote shell session, or write files non-interactively using `cat << 'EOF' \| sudo tee ...`. |
| `docker pull ghcr.io/...: unauthorized` | Newly generated GitHub Packages default to Private visibility. | In GitHub, go to Package Settings $\to$ Danger Zone $\to$ Change visibility to **Public** (or run `docker login ghcr.io`). |
| `WARNING: terminal is not fully functional` when running `systemctl status` | Command opens the `less` pager over an unconfigured SSH terminal. | Press `Enter`, exit with `q`, and use `--no-pager` on command invocations (e.g. `journalctl -u finance-sim --no-pager`). |
| Rate-limiter blocks all users with `429 Too Many Requests` | Nginx reverse proxy omits `X-Forwarded-For`, causing `slowapi` to treat all global requests as originating from `127.0.0.1`. | Add `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` to `/etc/nginx/sites-available/default` and run `sudo systemctl reload nginx`. |
| Pytest fails with `429 Too Many Requests` on rate-limited endpoints | `slowapi` counts rapid `TestClient` requests from the same test client IP against the per-minute limit. | Set `limiter.enabled = False` inside the `autouse=True` session fixture in `tests/conftest.py`. |
| `psycopg2.OperationalError: could not connect to server: Connection refused` | FastAPI container booted before PostgreSQL was ready, or database is listening on the wrong interface. | Verify database container is running (`docker ps`), verified socket binding is `127.0.0.1:5432`, and ensure container uses `--network host`. |
| `dial tcp ...:22: i/o timeout` in GitHub Actions deploy job | AWS EC2 Security Group inbound rule for SSH (Port 22) is restricted to "My IP", silently dropping incoming packets from GitHub's dynamic runner IPs. | In AWS EC2 Console $\to$ Security Groups $\to$ Edit Inbound Rules: change SSH Port 22 source from "My IP" to `Anywhere-IPv4` (`0.0.0.0/0`). |
| Outbound API response serializes ORM models as empty dictionaries (`"players": [{}, {}]`) | `session.commit()` expires loaded ORM objects by default (`expire_on_commit=True`), clearing internal `__dict__` attributes before FastAPI/Pydantic serialization. | Re-fetch the committed models via a single SELECT query (`session.exec(select(Model).where(...)).all()`) or loop and invoke `session.refresh(instance)`. |
| Nginx returns `403 Forbidden` on `/` (`directory index of "/var/www/ninewards/" is forbidden` in `/var/log/nginx/error.log`) | `index.html` is missing from the Nginx `root` directory (empty folder or `rsync` nested `dist/` inside `/var/www/ninewards/dist/`). | Check `ls -la /var/www/ninewards` and re-run `rsync` with a trailing slash on `dist/` (`rsync -avz --delete ... dist/ ubuntu@host:/var/www/ninewards/`). |
