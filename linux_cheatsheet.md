# Linux & DevOps Command Cheatsheet

This document tracks all the shell commands, their meanings, and the specific use cases encountered during the project.

## 0. Shell Operators & Process Control (Bash)
- `<command> &`
  - **Meaning:** Forks the command into the background as an asynchronous job, freeing the interactive terminal prompt immediately.
  - **Use Case:** Used to run long-running tasks in the background; must be quoted if present in branch names or arguments (`git push origin "branch&name"`) to prevent accidental command splitting.
- `git push origin "<branch-name>"`
  - **Meaning:** Quotes the target branch argument to prevent Bash from interpreting special metacharacters like `&`, `;`, or spaces as shell operators.

## 1. Docker Fundamentals
- `COPY --from=<image> <source> <dest>` (Dockerfile directive)
  - **Meaning:** Copies files or binaries directly from a separate image (or build stage) into the current container image.
  - **Use Case:** Used to pull the pre-compiled `uv` binary from `ghcr.io/astral-sh/uv:latest` without running slow package manager installs.
- `uv sync --frozen --no-install-project --no-dev`
  - **Meaning:** Installs only production dependencies from `uv.lock` into `.venv`, skipping development packages (`--no-dev`) and skipping application source installation (`--no-install-project`).
  - **Use Case:** Used in Dockerfile builds to maximize layer caching so dependency installation is skipped when only application code changes.
- `docker build -t <image-name> .`
  - **Meaning:** Instructs Docker to build an image from a `Dockerfile` in the current directory (`.`) and tags it with a human-readable name.
  - **Use Case:** Used to bake our Python/FastAPI application and its dependencies into a reproducible, portable container image (`finance-sim`).
- `docker compose up -d --build`
  - **Meaning:** Reads `docker-compose.yml`, forces Docker to rebuild service images (`--build`) with updated code/dependencies, and boots all multi-container services in detached background mode (`-d`).
  - **Use Case:** Used when dependencies (`requirements.txt`) change to ensure our backend image has the new packages while orchestrating PostgreSQL alongside it.
- `docker compose logs <service> --tail <N>`
  - **Meaning:** Fetches the last `N` lines of stdout/stderr logs from a specific running or stopped container service.
  - **Use Case:** Used to inspect unhandled exceptions and full Python tracebacks when the API returns `500 Internal Server Error`.
- `docker compose logs -f <service> --tail <N>`
  - **Meaning:** Follows (`-f`) live container log streams in real-time, starting from the last `N` lines.
  - **Use Case:** Used while actively testing endpoints in the browser/Swagger UI to see instant tracebacks the second a request fails.
- `docker compose logs <service> | grep -C <N> "<pattern>"`
  - **Meaning:** Pipes container logs to `grep` to filter for `<pattern>`, including `<N>` lines of context (`-C`) before and after each match.
  - **Use Case:** Used to filter out library internal noise and jump straight to the application code lines (`grep -C 3 "app/"`) in a massive Python traceback.
- `docker compose logs <service> | less`
  - **Meaning:** Pipes container logs into the interactive `less` terminal pager, enabling arrow-key scrolling and in-terminal search (`/` to search, `n` for next match, `q` to quit).
  - **Use Case:** Used to inspect long crash logs without overflowing the terminal scrollback buffer.
- `docker compose down -v`
  - **Meaning:** Stops running services, removes their containers and networks, and destroys all attached named volumes (`-v`).
  - **Use Case:** Used in development to wipe stale PostgreSQL data and force a fresh database schema rebuild when columns change without a migration tool.
- `docker compose up -d`
  - **Meaning:** Creates and boots up all defined multi-container services in the background (detached mode) using existing images.
  - **Use Case:** Used to start the stack or spin up a clean database after wiping old volumes.
- `docker compose up -d <service>`
  - **Meaning:** Creates and starts only the specified container service (e.g., `docker compose up -d db` for PostgreSQL) in detached mode, leaving other services stopped.
  - **Use Case:** Essential for the hybrid dev setup where you run the database in Docker while developing and debugging the backend locally on the host.
- `docker compose exec <service> <command>`
  - **Meaning:** Executes an interactive or one-off command directly inside an actively running container.
  - **Use Case:** Used to inspect files, permissions, and processes inside the `db` container (`docker compose exec db ls -ld /var/lib/postgresql/data`).
- `docker volume create <volume_name>`
  - **Meaning:** Explicitly creates a managed named Docker storage volume in `/var/lib/docker/volumes/` that persists independently of container lifecycles.
  - **Use Case:** Used on EC2 (`docker volume create postgres_data`) to ensure database files survive container recreations and reboots.
- `docker run -d -p 127.0.0.1:<host_port>:<container_port> <image>`
  - **Meaning:** Binds the container's exposed port strictly to the host's loopback interface (`127.0.0.1`), rejecting external network packets while permitting local processes to connect.
  - **Use Case:** Used on EC2 (`-p 127.0.0.1:5432:5432`) to isolate the production PostgreSQL database socket from the public internet.

## 2. Python Virtual Environments (`uv`)
- `uv venv`
  - **Meaning:** Creates an isolated Python environment (a hidden `.venv` folder) so project dependencies don't conflict with global system packages.
  - **Use Case:** Used to create a safe space for FastAPI and SQLModel to live on the host machine so the code editor stops throwing missing import errors.
- `source .venv/bin/activate`
  - **Meaning:** Modifies the current terminal session's `$PATH` to prioritize the virtual environment's binaries over the global ones.
  - **Use Case:** Used before installing packages or running the server so the terminal knows to look inside `.venv` first.
- `uv init --bare`
  - **Meaning:** Initializes a minimal `pyproject.toml` specification file in the current working directory without generating unwanted stub files or scaffolding.
  - **Use Case:** Used to transition our repository from a legacy `requirements.txt` into modern PEP 621 packaging.
- `uv add <package>`
  - **Meaning:** Resolves a dependency, adds it to `[project.dependencies]` in `pyproject.toml`, and immediately updates `uv.lock`.
  - **Use Case:** Used to declare production runtime packages (`fastapi`, `sqlmodel`, `bcrypt`, `slowapi`).
- `uv add --dev <package>`
  - **Meaning:** Declares a package strictly in the development dependency group (`[dependency-groups] dev`) in `pyproject.toml`.
  - **Use Case:** Used for testing frameworks (`pytest[httpx2]`) so they are excluded from lean production Docker builds.
- `uv pip install <package>`
  - **Meaning:** Installs a specific third-party package directly from PyPI into the active virtual environment (`.venv`).
  - **Use Case:** Used to install new runtime dependencies like `slowapi` on-the-fly without waiting to run a full requirements sync.
- `uv pip install -r requirements.txt`
  - **Meaning:** Reads the text file and installs all listed dependencies directly into the active virtual environment.
  - **Use Case:** Used to install `fastapi`, `uvicorn`, `sqlmodel`, and `pydantic[email]` locally.
- `uv lock`
  - **Meaning:** Resolves all direct and indirect dependencies and writes a deterministic, cross-platform lockfile (`uv.lock`).
  - **Use Case:** Equivalent to generating `package-lock.json` in Node.js, pinning exact versions and hashes for bulletproof production builds.
- `uv sync`
  - **Meaning:** Synchronizes the environment precisely with `uv.lock`, adding missing packages and removing extraneous ones.
  - **Use Case:** Equivalent to `npm ci` in Node.js, ensuring an exact, reproducible environment across all machines.
- `uv run <command>`
  - **Meaning:** Automatically detects the `.venv`, activates it temporarily, runs the specified command, and safely exits.
  - **Use Case:** Used to safely start the local dev server (`uv run uvicorn app.main:app --reload`) without needing to manually run `source` first.
- `uv run --env-file .env uvicorn app.main:app --reload`
  - **Meaning:** Uses `uv` to load environment variables from `.env` directly into the operating system process environment before launching Uvicorn with hot-reloading.
  - **Use Case:** Used for local development to inject environment variables at the process level without needing to install optional third-party Python packages like `python-dotenv`.
- `uv run pytest`
  - **Meaning:** Automatically executes the pytest test runner inside the virtual environment, discovering and running all tests matching `test_*.py`.
  - **Use Case:** Used to execute unit and integration test suites instantly from the terminal without manual browser clicks.
- `uv run pytest -v -s`
  - **Meaning:** Runs pytest in verbose mode (`-v`) showing each test's name and status, and disables stdout capturing (`-s`) so `print()` statements appear live.
  - **Use Case:** Used when debugging failing tests to inspect test setup, intermediate variables, and tracebacks.
- `uv run --env-file .env python -m pytest`
  - **Meaning:** Runs pytest as a Python module (`-m`) while injecting environment variables directly from `.env`, ensuring both `app` module imports (`sys.path`) and database connection strings are available.
  - **Use Case:** The standard, full command to run backend test suites locally against a test database without environment or path errors.

## 3. File Permissions & User Identities
- `id`
  - **Meaning:** Prints real and effective user ID (`uid`), group ID (`gid`), and all supplemental groups for the active user.
  - **Use Case:** Used to verify our host user identity (`roam`, UID 1000) and check administrative (`wheel`) and Docker group privileges.
- `ls -ld <path>`
  - **Meaning:** Lists detailed directory metadata (permissions, owner, group) for the target folder itself (`-d`) instead of listing its contents.
  - **Use Case:** Used to inspect directory ownership (`postgres:postgres`) and permission bits (`drwx------` / 700) on database directories.
- `sudo ls /var/lib/docker/volumes`
  - **Meaning:** Runs the list command with elevated root privileges to bypass the restrictive 700 permissions on `/var/lib/docker/`.
  - **Use Case:** Used to locate where Docker physically stores the underlying directory for our named volume (`finance-simulator_vessel`) on the Linux host filesystem.
- `chmod +x <filename>`
  - **Meaning:** Changes the file mode to add the executable (`+x`) permission.
  - **Use Case:** Used to tell the Linux kernel that our `backup.sh` text file is allowed to be executed as a program.

## 4. Script Execution
- `./<filename>`
  - **Meaning:** Explicitly tells Linux to look in the current directory (`.`) for the program to execute.
  - **Use Case:** Used to run our `backup.sh` script, bypassing the security feature where Linux refuses to blindly search the current directory for executable commands.
- `python -c "<code_string>"`
  - **Meaning:** Passes a raw string of Python code directly to the interpreter.
  - **Use Case:** Used to quickly test if `from app.main import app` would crash with an `ImportError` without having to boot up the entire Uvicorn server.

## 5. Archives and Compression
- `tar -czf <destination.tar.gz> <target_folder>`
  - **Meaning:** Collects multiple files into an archive (`-c`), compresses them using gzip (`-z`), and outputs them to a specific file (`-f`).
  - **Use Case:** Used in our backup script to squish the entire `project-alpha` directory into a single, highly compressed backup file.

## 6. Command Substitution
- `$(<command>)`
  - **Meaning:** Executes the command inside the parentheses and replaces itself with the text output of that command.
  - **Use Case:** Used `$(date +%F)` inside the `tar` command to automatically inject the current date into the backup filename (e.g., `backup-2026-10-08.tar.gz`).

## 7. Task Scheduling
- `crontab -e`
  - **Meaning:** Opens the current user's cron table for editing.
  - **Use Case:** Used to schedule our backup script to run automatically every single night at 3:30 AM using the expression `30 3 * * *`.

## 8. Version Control (Git)
- `git merge <branch>`
  - **Meaning:** Joins development histories together by integrating commits from the specified branch into the current checked-out branch. If the current branch has no diverging commits, Git performs a "Fast-forward" merge by advancing the branch pointer directly.
  - **Use Case:** Used to bring all completed Milestone 2 backend code and documentation from `start/core-compose` into `start/CI-CD&EC2` with a clean fast-forward.

## 9. Secure Shell (SSH) & Cloud Administration
- `chmod 400 <private_key.pem>`
  - **Meaning:** Sets strict read-only permissions for the file owner (`r--------`) and removes all permissions for group and others.
  - **Use Case:** Required by OpenSSH to connect using private keys, preventing the "UNPROTECTED PRIVATE KEY FILE!" rejection error.
- `ssh -i <path_to_key.pem> <username>@<public_ip>`
  - **Meaning:** Initiates a cryptographically authenticated SSH connection to a remote server using a specific identity file (private key).
  - **Use Case:** Used to securely connect to our newly provisioned AWS EC2 Ubuntu instance in Sydney (`ssh -i ~/.ssh/finance-sim-key.pem ubuntu@54.xxx.xxx.xxx`).
- `mkdir -p ~/.ssh && mv ~/Downloads/<key.pem> ~/.ssh/`
  - **Meaning:** Ensures the standard hidden SSH configuration directory exists (`-p` creates parents without error if already exists) and moves the downloaded private key into it.
  - **Use Case:** Used to organize cloud private keys in the standard POSIX location on our local machine.

## 10. Linux Host Firewall (`ufw`) & SSH Hardening
- `sudo ufw default deny incoming`
  - **Meaning:** Sets the global firewall policy to drop/reject all inbound network connections unless an explicit ALLOW rule matches.
  - **Use Case:** Used to establish a zero-trust default-deny posture on our EC2 server.
- `sudo ufw default allow outgoing`
  - **Meaning:** Sets the global firewall policy to permit all outbound traffic originating from the server.
  - **Use Case:** Used so our EC2 server can query DNS, run `apt update`, and pull container images from external registries.
- `sudo ufw allow OpenSSH` (or `sudo ufw allow 22/tcp`)
  - **Meaning:** Adds an ingress rule permitting incoming connections on TCP port 22 (SSH).
  - **Use Case:** Mandatory rule applied before activating UFW to prevent permanently locking ourselves out of the remote machine.
- `sudo ufw allow 80/tcp && sudo ufw allow 443/tcp`
  - **Meaning:** Opens ingress TCP ports 80 (HTTP) and 443 (HTTPS) across both IPv4 and IPv6.
  - **Use Case:** Used to permit public web traffic to reach our FastAPI web application and reverse proxy.
- `sudo ufw enable`
  - **Meaning:** Compiles user-defined rules into Linux kernel netfilter/nftables rules and enables the firewall service across system reboots.
  - **Use Case:** Used to activate host-based firewall enforcement.
- `sudo ufw status verbose`
  - **Meaning:** Queries the kernel packet filter and prints the live status, default incoming/outgoing policies, and all active port rules.
  - **Use Case:** Used to audit the firewall state and verify our port rules are active.
- `sudo sshd -T`
  - **Meaning:** Runs the OpenSSH server daemon in configuration test mode, merging `/etc/ssh/sshd_config` and drop-ins in `/etc/ssh/sshd_config.d/`, and dumping the live running directives to stdout.
  - **Use Case:** Used (`sudo sshd -T | grep -E "passwordauthentication|permitrootlogin"`) to verify the server strictly requires cryptographic keys and blocks password authentication.

## 11. Process Management & System Daemons (systemd)
- `sudo systemctl enable --now <service>`
  - **Meaning:** Simultaneously enables a service to launch automatically across system reboots and starts (`--now`) the daemon process immediately.
  - **Use Case:** Used to start and enable the Docker engine on our EC2 instance (`sudo systemctl enable --now docker`).
- `sudo usermod -aG <group> <user>`
  - **Meaning:** Appends (`-a`) the user to a supplemental group (`-G`) without removing them from their existing assigned groups.
  - **Use Case:** Used to grant the `ubuntu` user access to the Docker UNIX socket (`sudo usermod -aG docker ubuntu`).
- `newgrp <group>`
  - **Meaning:** Switches the current shell session's effective group ID to `<group>`, applying newly granted group memberships without needing to log out and reconnect via SSH.
  - **Use Case:** Used (`newgrp docker`) to immediately run `docker ps` without `sudo`.
- `sudo systemctl daemon-reload`
  - **Meaning:** Forces systemd (PID 1) to rescan `/etc/systemd/system/` on disk, reload unit file definitions, and rebuild its dependency tree.
  - **Use Case:** Required after creating or editing `/etc/systemd/system/finance-sim.service` before enabling or starting it.
- `sudo systemctl status <service>`
  - **Meaning:** Queries systemd for the live operational lifecycle state, Main PID, memory usage, and recent log output of a service.
  - **Use Case:** Used (`sudo systemctl status finance-sim`) to verify our background daemon is active and healthy.
- `journalctl -u <service> -n <N> --no-pager`
  - **Meaning:** Fetches the last `<N>` lines of stdout/stderr logs for a specific unit (`-u`) from the systemd-journald database, streaming text directly to stdout without locking the terminal into a pager (`--no-pager`).
  - **Use Case:** Used (`journalctl -u finance-sim -n 20 --no-pager`) to inspect FastAPI boot logs and database connection commits.

## 12. Terminal Emulation & Non-Interactive File Writing
- `export TERM=xterm-256color`
  - **Meaning:** Overrides the terminal emulator identifier for the active shell session with a standard ANSI/xterm profile found in all Linux distributions.
  - **Use Case:** Used to fix `ncurses: cannot initialize terminal type ($TERM="xterm-kitty")` when SSHing from Kitty/Alacritty into a minimal server.
- `echo 'export TERM=xterm-256color' >> ~/.bashrc`
  - **Meaning:** Appends the terminal environment variable permanently to the bash shell startup script.
  - **Use Case:** Prevents `ncurses: cannot initialize terminal type` from ever appearing on new SSH logins.
- `cat << 'EOF' | sudo tee <filepath>`
  - **Meaning:** Streams a multiline heredoc (`<< 'EOF'`) into standard input of `sudo tee`, writing the content with root permissions without needing an interactive text editor.
  - **Use Case:** Used to write systemd unit files (`/etc/systemd/system/finance-sim.service`) cleanly on remote cloud servers without terminal rendering issues.

## 13. Network Inspection & Probing
- `curl -I <url>`
  - **Meaning:** Issues an HTTP `HEAD` request instead of `GET`, fetching only the HTTP response status code and headers without downloading the response payload body.
  - **Use Case:** Used (`curl -I http://localhost:8000/docs`) to verify that our FastAPI backend is live and serving custom security headers.
- `docker run --network host <image>`
  - **Meaning:** Attaches the container directly to the host's network namespace instead of creating an isolated Docker bridge network.
  - **Use Case:** Used in `finance-sim.service` so FastAPI can communicate directly with PostgreSQL on `127.0.0.1:5432` without complex bridge networking.

## 14. Web Servers & Reverse Proxies (Nginx)
- `sudo apt install -y nginx`
  - **Meaning:** Installs the high-performance Nginx HTTP web server and reverse proxy package via APT.
  - **Use Case:** Used to install Nginx on our EC2 server to manage public web ports (80/443).
- `sudo nginx -t`
  - **Meaning:** Tests the Nginx configuration files for syntax errors, missing semicolons, or invalid directives without restarting or interrupting active connections.
  - **Use Case:** Mandatory safety command run before applying any Nginx reverse proxy configuration change.
- `sudo systemctl reload nginx`
  - **Meaning:** Instructs the running Nginx master process to hot-reload configuration files gracefully, spawning new worker processes while allowing old workers to finish existing requests without dropping traffic.
  - **Use Case:** Used to activate reverse proxy rules without taking the web server offline.
- `sudo tail -f /var/log/nginx/access.log`
  - **Meaning:** Streams incoming HTTP client requests arriving at the Nginx web server in real time.
  - **Use Case:** Used to verify that external traffic is hitting Nginx and to see client IPs and HTTP response status codes.
- `sudo tail -f /var/log/nginx/error.log`
  - **Meaning:** Streams web server and upstream connection error logs in real time.
  - **Use Case:** Used to diagnose upstream connection refused errors (`502 Bad Gateway`) if the backend service crashes or fails to listen on port 8000.

## 15. TLS/SSL & Automated Certificate Management (Certbot)
- `sudo apt install -y certbot python3-certbot-nginx`
  - **Meaning:** Installs the Electronic Frontier Foundation's Certbot CLI tool alongside its automated Nginx web server integration plugin.
  - **Use Case:** Used to automate obtaining and installing Let's Encrypt TLS/SSL certificates on EC2.
- `sudo certbot --nginx -d <domain>`
  - **Meaning:** Prompts Certbot to authenticate domain ownership via the ACME protocol, download an official Let's Encrypt SSL certificate, automatically edit Nginx configs to listen on Port 443 with modern TLS parameters, and configure an automatic HTTP-to-HTTPS 301 redirect.
  - **Use Case:** Single-command setup for production HTTPS on Nginx (`sudo certbot --nginx -d ninewards.duckdns.org`).
- `sudo certbot delete --cert-name <domain>`
  - **Meaning:** Permanently removes an existing certificate, its private key symlinks, and its `/etc/letsencrypt/renewal/<domain>.conf` renewal configuration from Certbot management.
  - **Use Case:** Used after migrating domains (`sudo certbot delete --cert-name assaycoin.duckdns.org`) so the automated Certbot renewal timer stops attempting to renew the retired domain (always remove Nginx references to the old `.pem` paths first).
- `sudo certbot renew --dry-run`
  - **Meaning:** Simulates the background certificate renewal process without actually modifying or renewing active certificates on disk.
  - **Use Case:** Used to verify that automated cron/systemd renewal timers will succeed before certificates expire.
- `systemctl list-timers | grep certbot`
  - **Meaning:** Checks systemd's active timer schedules to verify that the automated certbot renewal daemon is scheduled and active.
  - **Use Case:** Confirms zero-maintenance certificate renewal is operational on the server.

## 16. Git File Status Indicators & Symbolic Links
- `git status -s`
  - **Meaning:** Displays a short, compact status of working tree changes with 2-letter status codes:
    - `T` (**Typechange**): A tracked regular file was replaced on disk with a symbolic link (or vice-versa).
    - `U` (**Untracked** / `??`): A new file on disk not yet tracked by Git.
    - `M` (**Modified**): File content changed compared to the index.
    - `D` (**Deleted**): Tracked file was removed from disk.
    - `R` (**Renamed**): File was moved or renamed.
  - **VS Code Gutter Indicators:**
    - `U, ↪`: Untracked file that is a **symbolic link** (`↪` icon indicates a link/alias pointing to another file).
  - **Use Case:** Fast diagnosis of working directory state and understanding VS Code gutter indicators.
- `ls -l <file>`
  - **Meaning:** Long listing displaying the 10-character file permission string (e.g., `-rw-r-----` = octal `640`: char 1 file type `-`/`d`/`l`, chars 2–4 owner `rw-` = `6`, chars 5–7 group `r--` = `4`, chars 8–10 others `---` = `0`) and symlink target pointer (`link -> target`).
  - **Use Case:** Inspecting exact file permissions (such as verifying `-rw-r-----` / `640` on restricted config/secret files) or verifying whether a file is a physical file or a symlink.
- `rm <symlink_or_file>`
  - **Meaning:** Deletes the specified file or symbolic link pointer without touching the target file it points to.
  - **Use Case:** Cleaning up redundant symlinks or untracked duplicate files after renaming (`rm game_code.md`).
- `git mv <old_file> <new_file>`
  - **Meaning:** Renames or moves a file in both the filesystem and Git index simultaneously, avoiding dangling symlinks or split tracked/untracked states.
  - **Use Case:** Clean, single-command file renames for files already tracked in Git.

## 17. Static Frontend CI/CD & GitOps Deployment
- `npm run dev`
  - **Meaning:** Starts the local development server (such as Vite / Node.js) with Hot Module Replacement (HMR) for live front-end preview.
  - **Use Case:** Used to test React UI, client-side WebGL shaders, canvas simulations, themes, and layout changes locally before committing.
- `npm run build`
  - **Meaning:** Compiles and bundles TypeScript, React, and CSS assets into an optimized, minified, production-ready static directory (`dist/`).
  - **Use Case:** Executed automatically inside the Cloudflare Pages CI/CD ephemeral build runner upon webhook notification to generate static assets for global CDN deployment.
- `git add . && git commit -m "..." && git push`
  - **Meaning:** Chains three Git operations sequentially: stages all working tree changes (`git add .`), creates a versioned snapshot commit with an audit log message (`git commit -m "..."`), and pushes commits to the remote repository on GitHub (`git push`).
  - **Use Case:** Primary developer workflow for automated GitOps deployments; pushing to `main` triggers Cloudflare Pages to rebuild and deploy live to edge nodes worldwide in 30–60 seconds.

## 18. Database Migrations (Alembic) & PostgreSQL Container CLI (`psql`)
- `docker exec -it postgres-dev psql -U postgres -d finance-sim-db`
  - **Meaning:** Opens an interactive PostgreSQL (`psql`) shell inside the running `postgres-dev` Docker container, connecting as user `postgres` (`-U`) to database `finance-sim-db` (`-d`).
  - **Use Case:** Entering PostgreSQL interactively to inspect tables (`\dt`, `\d gamesession`) or run SQL statements like `ALTER TABLE` instead of typing SQL into bash.
- `docker exec -i postgres-dev psql -U postgres -d finance-sim-db -c "ALTER TABLE ...;"`
  - **Meaning:** Executes a single SQL command (`-c`) directly against the PostgreSQL container from the host shell and exits immediately (omits `-t` so it works cleanly in scripts/one-liners).
  - **Use Case:** Applying a one-line schema change (e.g., adding `has_moved` or `ALTER TABLE gamesession ADD COLUMN consumed_tiles JSON NOT NULL DEFAULT '[]';`) without entering the interactive `psql` prompt.
- `docker compose up -d db`
  - **Meaning:** Starts only the `db` service defined in `docker-compose.yml` in detached background mode (`-d`).
  - **Use Case:** Booting `postgres-dev` before running `psql`, `uvicorn`, or `pytest` locally without starting the containerized backend.
- `\dn` *(inside `psql`)*
  - **Meaning:** Lists all schemas (namespaces/folders, such as `public`) in the currently connected PostgreSQL database.
  - **Use Case:** Inspecting which schemas exist inside a database (e.g., verifying `public` was recreated cleanly after `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`).
- `\dt` *(inside `psql`)*
  - **Meaning:** Lists all tables in the currently connected PostgreSQL database.
  - **Use Case:** Quickly verifying that `SQLModel.metadata.create_all()` created the expected tables.
- `\d <table>` *(inside `psql`, e.g. `\d gamesession`)*
  - **Meaning:** Describes a table's columns, types, nullability, defaults, and constraints.
  - **Use Case:** Confirming an `ALTER TABLE` migration added the column with the right type and default value.
- `\q` *(inside `psql`)*
  - **Meaning:** Exits the interactive `psql` prompt and returns to the host bash shell.
  - **Use Case:** Cleanly closing your database CLI session when done.
- `uv run alembic revision --autogenerate -m "<message>"`
  - **Meaning:** Compares `SQLModel.metadata` against the live database schema and generates a versioned Python migration script (equivalent to `drizzle-kit generate`).
  - **Use Case:** Creating repeatable, version-controlled database schema migrations in FastAPI + SQLModel projects.
- `uv run alembic upgrade head`
  - **Meaning:** Applies all pending Alembic migrations up to the latest revision (`head`), updating the `alembic_version` tracking table (equivalent to `drizzle-kit migrate`).
  - **Use Case:** Migrating local or production PostgreSQL schemas safely during development and CI/CD deployments.
- `uv run alembic downgrade -1`
  - **Meaning:** Reverts the most recently applied Alembic migration by one step.
  - **Use Case:** Rolling back a faulty schema change cleanly.
- `select(WalletTable).where(WalletTable.account_id == user_id).with_for_update()` *(SQLModel / PostgreSQL `SELECT ... FOR UPDATE`)*
  - **Meaning:** Places a PostgreSQL row-level exclusive lock on the matched row for the duration of the current transaction until `session.commit()` or rollback.
  - **Use Case:** Preventing double-spend TOCTOU race conditions when checking and deducting a user's `WalletTable.balance` in `POST /store/purchase` or `POST /wallet/transfer`.
- `docker exec -it postgres-prod sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d accounttable"'`
  - **Meaning:** Runs `psql` inside the Postgres container using single-quoted `sh -c '...'` so `$POSTGRES_USER` and `$POSTGRES_DB` expand inside the container (not on the host), avoiding `FATAL: role "postgres" does not exist` when a custom superuser was configured.
  - **Use Case:** Inspecting production Postgres table schemas safely without hardcoding or printing database credentials.
- `docker exec -i postgres-prod sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"'`
  - **Meaning:** Drops the entire `public` schema (including all tables, sequences, and foreign keys via `CASCADE`) and immediately recreates an empty `public` schema while keeping the database, roles, and permissions intact.
  - **Use Case:** Cleanly resetting a pre-launch / dev PostgreSQL database (after stopping the API with `sudo systemctl stop finance-sim`) so `SQLModel.metadata.create_all()` rebuilds all tables with the latest columns on restart. *(Never use on a live production database with real user data — use Alembic migrations instead.)*

## 19. Nginx Same-Origin SPA Deployment, `rsync` & Debugging
- `docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Image}}"`
  - **Meaning:** Lists running Docker containers in a clean, custom-formatted table showing only container name, status, and image without line-wrapping.
  - **Use Case:** Quickly finding exact container names (`finance-sim-api`, `postgres-prod`) on narrow SSH terminals before running `docker logs` or `docker exec`.
- `sudo mkdir -p /var/www/ninewards && sudo chown -R ubuntu:www-data /var/www/ninewards`
  - **Meaning:** Creates the static web root directory (`-p` creates parent dirs if needed) and sets ownership to user `ubuntu` (deployer) and group `www-data` (Nginx worker).
  - **Use Case:** Preparing an EC2 static directory so `rsync` over SSH can write frontend builds while Nginx can serve them safely.
- `sudo cp /etc/nginx/sites-available/default /etc/nginx/sites-available/default.bak`
  - **Meaning:** Creates a backup copy of the active Nginx site config before editing it.
  - **Use Case:** Safe production configuration hygiene so you can roll back immediately if an edit breaks routing.
- `sudo nano +20 /etc/nginx/sites-available/default`
  - **Meaning:** Opens the file in `nano` with the cursor positioned directly on line 20.
  - **Use Case:** Jumping straight to the exact line number reported by `sudo nginx -t` when fixing a syntax error.
- `sudo nginx -t && sudo systemctl reload nginx`
  - **Meaning:** Validates Nginx configuration syntax (`-t`) and, only if valid (`&&`), hot-reloads Nginx worker processes with zero dropped connections.
  - **Use Case:** Applying `location /api/` and SPA `try_files` changes safely in production.
- `sudo tail -n 15 /var/log/nginx/error.log`
  - **Meaning:** Prints the last 15 lines of Nginx's error log.
  - **Use Case:** Diagnosing `403 Forbidden` (e.g., `directory index of "/var/www/ninewards/" is forbidden` vs. `Permission denied`) or `502 Bad Gateway` errors immediately.
- `VITE_API_URL=/api npm run build`
  - **Meaning:** Builds the Vite React production bundle (`frontend/dist/`) with `VITE_API_URL` baked in as `/api` for same-origin routing.
  - **Use Case:** Compiling the frontend so every API request targets `/api/...` on the same HTTPS domain as the SPA.
- `rsync -avz --delete -e "ssh -i <your-ec2-key.pem>" dist/ ubuntu@ninewards.duckdns.org:/var/www/ninewards/`
  - **Meaning:** Incrementally synchronizes the **contents** of `dist/` (trailing slash!) to EC2 over SSH using archive mode (`-a`), verbose output (`-v`), compression (`-z`), and deleting stale remote files (`--delete`).
  - **Use Case:** Deploying updated React static builds to EC2 cleanly without leaving orphaned JS/CSS bundles behind.
- `curl -o /dev/null -s -w "DNS: %{time_namelookup}s | TCP: %{time_connect}s | TLS: %{time_appconnect}s | Server(TTFB): %{time_starttransfer}s | Total: %{time_total}s\n" https://ninewards.duckdns.org/api/`
  - **Meaning:** Discards the response body (`-o /dev/null`), hides progress (`-s`), and prints exact timing breakdowns (`-w`) for DNS lookup, TCP handshake, TLS negotiation, Time To First Byte (TTFB), and total latency.
  - **Use Case:** Proving whether production lag comes from geographic network RTT (e.g., AWS Sydney distance) vs. slow backend/database processing on EC2.
- `free -h && uptime`
  - **Meaning:** Displays human-readable RAM/swap usage (`free -h`) and 1/5/15-minute CPU load averages (`uptime`).
  - **Use Case:** Checking whether a free-tier EC2 instance (`t2.micro`/`t3.micro`) is running out of memory, swapping to EBS disk, or CPU-throttled.



