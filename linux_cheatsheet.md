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

