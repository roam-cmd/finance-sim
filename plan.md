# DevOps/Cloud-Focused Plan (FastAPI as Foundation)

**Sep 21, 2026 → Jan 1, 2027 (\~14.5 weeks)**

DevOps and cloud (AWS) are the primary track. FastAPI is scoped down to "build one solid app to operate," not a mastery goal — no second project, no deep API feature work. Frontend is off the table (handled by AI elsewhere).

**Weeks 1–4:** 1.5h backend + 2.5h DevOps/day (4h/day) **Weeks 5 onward:** backend drops to as-needed maintenance; effectively all 4h/day goes to DevOps/cloud.

**Linux thread:** rather than a dedicated "Linux week," raw Linux administration is woven into the DevOps column every week it applies — SSH, systemd, shell scripting, log debugging, permissions, firewalls. Nothing else was cut to make room for it; it rides alongside the AWS/cloud work, marked with **Linux:** in each cell.

---

## Phase 1 — Backend Foundation (Weeks 1–2)

*Just enough to have a real, working app worth deploying.*

| Week | Dates | Backend (1.5h/day) | DevOps (2.5h/day) | Goal by end of week |
| --- | --- | --- | --- | --- |
| 1 | Sep 21–27 | Schema/model separation mental model; scaffold project (routers, Pydantic schemas, SQLModel models, auth stub) | Linux refresh (permissions, systemd, package mgmt on Nobara) + shell scripting basics, `journalctl`, cron; reproducible dev env; start Docker basics (images, containers) | Repo scaffolded, runs locally, containerizes |
| 2 | Sep 28–Oct 4 | Core resources with REST semantics (POST→201+Location, GET/PUT/PATCH); JWT auth + dependency injection | docker-compose (app + MySQL); AWS account, IAM fundamentals, billing alarms. **Linux:** do this work from inside a Linux dev container/VM, practice file permissions on the compose volumes | Full stack runs via compose; AWS account set up safely |

---

## Phase 2 — Ship it, on AWS (Weeks 3–4)

*Backend work effectively wraps here. Milestone: live, HTTPS, CI/CD-deployed app on real cloud infra.*

| Week | Dates | Backend (1.5h/day) | DevOps (2.5h/day) | Goal by end of week |
| --- | --- | --- | --- | --- |
| 3 | Oct 5–11 | Idempotent action endpoint + strict validation; rate limiting, CORS, security headers | GitHub Actions CI (lint/test/build image → push to registry); launch an EC2 instance manually. **Linux:** SSH in and configure it by hand — harden SSH (key-only, disable root login), set up `ufw`/security-group-backed firewall rules, write a systemd unit file to run the app as a service | CI pipeline green; instance configured and running the app via systemd, not a foreground process |
| 4 | Oct 12–18 | pytest suite covering core logic + auth paths — **last dedicated backend week** | Reverse proxy + HTTPS on the EC2 instance; wire CI to auto-deploy on merge. **Linux:** log rotation (`logrotate`), review `journalctl` output for the app's systemd service, confirm the box survives a reboot cleanly | **Milestone: live, HTTPS, CI/CD-deployed app on AWS, self-managed on Linux** |

---

## Phase 3 — AWS Depth (Weeks 5–8)

*Backend hours fold into DevOps from here.*

| Week | Dates | Focus (4h/day) | Goal by end of week |
| --- | --- | --- | --- |
| 5 | Oct 19–25 | VPC deep dive: subnets, route tables, security groups, NAT gateway. **Linux:** use `ss`, `netstat`, `tcpdump`/`curl -v` from the instance itself to verify and debug the network paths you just built, instead of only trusting the AWS console | Can explain and rebuild your network topology; can debug connectivity from the shell |
| 6 | Oct 26–Nov 1 | IAM depth: policies, service roles, least-privilege; move secrets to AWS Secrets Manager / Parameter Store. **Linux:** manage the app's secret file permissions correctly (`chmod`/ownership), load secrets into the systemd service via `EnvironmentFile` | No secrets in the repo; IAM scoped tightly; secrets flow cleanly through systemd |
| 7 | Nov 2–8 | Container orchestration: migrate from the single EC2 instance to ECS (Fargate). **Linux:** stand up a small bastion/jump host on EC2 for cluster access and ongoing debugging, so you don't lose shell access entirely once workloads move to Fargate | App running on ECS; you still have a Linux box you can SSH into to poke at things |
| 8 | Nov 9–15 | Kubernetes basics locally (kind/minikube): pods, deployments, services, ConfigMaps/Secrets. **Linux:** kind's nodes are containers on your own Nobara machine — use `docker exec`/`crictl` to inspect them directly instead of only `kubectl`, so you're debugging at the host level too | Can compare ECS vs. K8s from direct experience, including host-level debugging |

---

## Phase 4 — IaC, Observability, Cert Prep (Weeks 9–11)

| Week | Dates | Focus (4h/day) | Goal by end of week |
| --- | --- | --- | --- |
| 9 | Nov 16–22 | Terraform: codify the AWS infra (VPC, ECS, IAM) as code; destroy/recreate to prove reproducibility. **Linux:** write the EC2 `user_data` bootstrap script yourself (bash) instead of using a pre-baked AMI, so provisioning-time Linux setup is still your own work | Infra reproducible from code, including a hand-written boot script |
| 10 | Nov 23–29 | Observability: CloudWatch metrics/alarms, structured log aggregation, alerting. **Linux:** install and configure the CloudWatch agent on a Linux host yourself, ship `journald` logs into it manually | Notified before you'd notice manually; log pipeline built by hand once |
| 11 | Nov 30–Dec 6 | Start AWS Certified Cloud Practitioner exam prep, consolidating weeks 5–10; schedule the exam | Exam scheduled, practice scores trending toward passing |

---

## Phase 5 — Cert Push + Hardening (Weeks 12–13)

| Week | Dates | Focus (4h/day) | Goal by end of week |
| --- | --- | --- | --- |
| 12 | Dec 7–13 | Finish CCP prep, sit the exam; start light Solutions Architect Associate topics as a bridge past Jan 1 | **CCP passed** (or sat); SAA groundwork laid |
| 13 | Dec 14–20 | Security/chaos hardening: least-privilege audit; simulate a failure and recover via IaC + CI/CD; staging environment mirroring prod. **Linux:** simulate the failure at the OS level too (kill the systemd service, fill disk, corrupt a config) and practice diagnosing it live over SSH before reaching for automation. Also spin up a runaway/hung process on purpose and track it down with `ps`, `top`, `strace`; deliberately break a package install (partial upgrade, missing dependency) and fix it live under a self-imposed time limit | Proven recovery from a real failure, including hands-on Linux triage under pressure, process-level debugging, and package management under pressure |

---

## Phase 6 — Wrap-up (Week 14 + final days)

| Week | Dates | Focus | Goal by end of week |
| --- | --- | --- | --- |
| 14 | Dec 21–27 | Document the infra architecture (diagram + runbook) as your primary portfolio artifact. Mock-interview yourself on IAM design, VPC layout, why ECS/K8s, IaC rationale — and on the Linux troubleshooting you did throughout. *Holiday week — shift hours around Dec 24–26 rather than dropping them.* | Can explain every infra and Linux decision end-to-end without notes |
| 15 (partial) | Dec 28–Jan 1 | Buffer; tailor resume bullets toward DevOps/Cloud Engineer titles, calling out hands-on Linux administration specifically | Ready to apply by Jan 1 |

---

## Notes

- Linux practice is heaviest weeks 1, 3–6, and 8–10 (where you're directly on a box or a local cluster node) and lighter weeks 7 and 11–12 (managed-service and exam-prep weeks) — that's the natural rhythm of the work, not a gap.
- AWS Certified Cloud Practitioner is scoped as achievable within this window; Solutions Architect Associate is a stretch goal that continues past Jan 1.
- If any week clicks faster than expected, pull the next task in the same track forward rather than idling.