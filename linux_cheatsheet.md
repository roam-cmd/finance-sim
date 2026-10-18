# Linux & DevOps Command Cheatsheet

This document tracks all the shell commands, their meanings, and the specific use cases encountered during the project.

## 1. Docker Fundamentals
- `docker build -t <image-name> .`
  - **Meaning:** Instructs Docker to build an image from a `Dockerfile` in the current directory (`.`) and tags it with a human-readable name.
  - **Use Case:** Used to bake our Python/FastAPI application and its dependencies into a reproducible, portable container image (`finance-sim`).
- `docker compose up -d --build`
  - **Meaning:** Reads `docker-compose.yml`, forces Docker to rebuild service images (`--build`) with updated code/dependencies, and boots all multi-container services in detached background mode (`-d`).
  - **Use Case:** Used when dependencies (`requirements.txt`) change to ensure our backend image has the new packages while orchestrating PostgreSQL alongside it.

## 2. Python Virtual Environments (`uv`)
- `uv venv`
  - **Meaning:** Creates an isolated Python environment (a hidden `.venv` folder) so project dependencies don't conflict with global system packages.
  - **Use Case:** Used to create a safe space for FastAPI and SQLModel to live on the host machine so the code editor stops throwing missing import errors.
- `source .venv/bin/activate`
  - **Meaning:** Modifies the current terminal session's `$PATH` to prioritize the virtual environment's binaries over the global ones.
  - **Use Case:** Used before installing packages or running the server so the terminal knows to look inside `.venv` first.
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

## 3. File Permissions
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
