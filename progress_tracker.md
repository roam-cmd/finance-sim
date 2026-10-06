# Progress Tracker: Finance Simulator & Cloud/DevOps Learning

This document tracks progress against the original `plan.md` schedule.

## Phase 1 — Backend Foundation (Weeks 1–2)

### Milestone 1: Scaffolding & Containerization (Week 1)
**Backend:**
- [ ] Understand Schema/model separation mental model
- [ ] Scaffold project (routers, Pydantic schemas, SQLModel models, auth stub)
**Linux/DevOps:**
- [ ] Linux refresh (permissions, systemd, package mgmt on Nobara)
- [ ] Practice shell scripting basics, `journalctl`, `cron`
- [ ] Set up a reproducible dev env
- [ ] Start Docker basics (images, containers)

### Milestone 2: Core Resources & Docker Compose (Week 2)
**Backend:**
- [ ] Implement core resources with REST semantics (POST→201+Location, GET/PUT/PATCH)
- [ ] Implement JWT auth + dependency injection
**Linux/DevOps:**
- [ ] Set up `docker-compose` (app + MySQL)
- [ ] Set up AWS account safely, IAM fundamentals, billing alarms
- [ ] Linux: Do this work from inside a Linux dev container/VM, practice file permissions on the compose volumes

---

## Phase 2 — Ship it, on AWS (Weeks 3–4)

### Milestone 3: CI/CD & EC2 Provisioning (Week 3)
**Backend:**
- [ ] Implement idempotent action endpoint + strict validation
- [ ] Implement rate limiting, CORS, security headers
**Linux/DevOps:**
- [ ] Set up GitHub Actions CI (lint/test/build image → push to registry)
- [ ] Launch an EC2 instance manually
- [ ] Linux: SSH in and configure it by hand (harden SSH with key-only/disable root login, set up `ufw`/security-group-backed firewall rules)
- [ ] Linux: Write a `systemd` unit file to run the app as a service (not a foreground process)

### Milestone 4: HTTPS & Auto-Deploy (Week 4 - Last backend week)
**Backend:**
- [ ] Write pytest suite covering core logic + auth paths
**Linux/DevOps:**
- [ ] Configure reverse proxy + HTTPS on the EC2 instance
- [ ] Wire CI to auto-deploy on merge
- [ ] Linux: Set up log rotation (`logrotate`)
- [ ] Linux: Review `journalctl` output for the app's systemd service
- [ ] Linux: Confirm the box survives a reboot cleanly

---

## Phase 3 — AWS Depth (Weeks 5–8)

### Milestone 5: VPC Deep Dive (Week 5)
- [ ] Create subnets, route tables, security groups, NAT gateway
- [ ] Linux: Use `ss`, `netstat`, `tcpdump`/`curl -v` from the instance itself to verify and debug the network paths you just built, instead of only trusting the AWS console

### Milestone 6: IAM Depth & Secrets Management (Week 6)
- [ ] Implement IAM depth: policies, service roles, least-privilege
- [ ] Move secrets to AWS Secrets Manager / Parameter Store
- [ ] Linux: Manage the app's secret file permissions correctly (`chmod`/ownership)
- [ ] Linux: Load secrets into the systemd service via `EnvironmentFile`

### Milestone 7: Container Orchestration (ECS) (Week 7)
- [ ] Migrate from the single EC2 instance to ECS (Fargate)
- [ ] Linux: Stand up a small bastion/jump host on EC2 for cluster access and ongoing debugging, so you don't lose shell access entirely once workloads move to Fargate

### Milestone 8: Kubernetes Basics (Local) (Week 8)
- [ ] Setup Kubernetes basics locally (`kind` or `minikube`): pods, deployments, services, ConfigMaps/Secrets
- [ ] Linux: Debug `kind`'s nodes (which are containers on your own Nobara machine) at the host level directly using `docker exec`/`crictl` instead of only `kubectl`

---

## Phase 4 — IaC, Observability, Cert Prep (Weeks 9–11)

### Milestone 9: Infrastructure as Code (Terraform) (Week 9)
- [ ] Codify the AWS infra (VPC, ECS, IAM) as code using Terraform
- [ ] Destroy/recreate to prove reproducibility
- [ ] Linux: Write the EC2 `user_data` bootstrap script yourself (bash) instead of using a pre-baked AMI, so provisioning-time Linux setup is still your own work

### Milestone 10: Observability (Week 10)
- [ ] Setup CloudWatch metrics/alarms, structured log aggregation, alerting
- [ ] Linux: Install and configure the CloudWatch agent on a Linux host yourself
- [ ] Linux: Ship `journald` logs into it manually

### Milestone 11: Cert Prep (Week 11)
- [ ] Start AWS Certified Cloud Practitioner exam prep, consolidating weeks 5–10
- [ ] Schedule the exam

---

## Phase 5 — Cert Push + Hardening (Weeks 12–13)

### Milestone 12: Certification & Bridge (Week 12)
- [ ] Finish CCP prep and sit the exam
- [ ] Start light Solutions Architect Associate topics as a bridge past Jan 1

### Milestone 13: Security, Chaos & Recovery (Week 13)
- [ ] Perform least-privilege audit
- [ ] Set up staging environment mirroring prod
- [ ] Simulate a failure and recover via IaC + CI/CD
- [ ] Linux: Simulate the failure at the OS level too (kill the systemd service, fill disk, corrupt a config) and practice diagnosing it live over SSH before reaching for automation
- [ ] Linux: Spin up a runaway/hung process on purpose and track it down with `ps`, `top`, `strace`
- [ ] Linux: Deliberately break a package install (partial upgrade, missing dependency) and fix it live under a self-imposed time limit

---

## Phase 6 — Wrap-up (Week 14 + final days)

### Milestone 14: Portfolio & Review (Week 14)
- [ ] Document the infra architecture (diagram + runbook) as your primary portfolio artifact
- [ ] Mock-interview yourself on IAM design, VPC layout, why ECS/K8s, IaC rationale — and on the Linux troubleshooting you did throughout

### Milestone 15: Resume Prep (Week 15)
- [ ] Buffer time
- [ ] Tailor resume bullets toward DevOps/Cloud Engineer titles, calling out hands-on Linux administration specifically
