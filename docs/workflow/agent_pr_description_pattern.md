# Agent PR Description Pattern

This document instructs agents (human or automated) how to format PRs and branch usage.

When an agent finishes work for a ticket, follow these steps:

1. Create a branch named for the ticket (see `docs/workflow/branching_and_pr_policy.md`).
2. Stage and commit changes to that branch with a concise commit message referencing the ticket.
3. Prepare a PR where the **title equals the ticket ID and short summary** (e.g. `ENV-02-T02 — Tauri desktop shell integration`).
4. Populate the PR body using the `.github/PULL_REQUEST_TEMPLATE.md` template. Save the writeup in `docs/pull_requests/<TICKET-ID>_<summary>.md`. Include concrete test steps and artifact locations.
5. Add labels that match the ticket type (e.g., `env`, `desktop`, `tauri`, `ready-for-review`).

Example PR workflow for agents:

- Branch: `ENV-02-T02`
- Commit: `ENV-02-T02: add Tauri scaffold and build script`
- PR title: `ENV-02-T02 — Tauri desktop shell integration`
- PR body: generated from template, listing files changed and how to verify.
