# Branching and Pull Request Policy

Goal: enforce 1:1 mapping between tickets and branches/PRs to keep history clear.

Branch naming:

- Use the ticket ID as the branch name. Examples:
  - `ENV-02-T02` (preferred short form)
  - `feat/ENV-02-T02-tauri-shell` (optional prefix for grouping)

PR naming:

- PR title must equal the ticket short name and summary, e.g.:
  - `ENV-02-T02 — Tauri desktop shell integration`

PR description pattern:

- Use `.github/PULL_REQUEST_TEMPLATE.md` as the canonical template.
- Store ticket-specific PR writeups in `docs/pull_requests/`, named `<TICKET-ID>_<summary>.md`.
- Include: Ticket, Summary, What I changed, How to test, Artifacts, Checklist, Related Tickets.

Agent guidance:

- Before implementing a new ticket, follow `docs/workflow/ticket_kickoff.md` to establish shared scope with the user.
- When creating branches, create one branch per ticket.
- When an agent opens a PR, use the ticket ID plus short summary as the title and populate the PR body from the template.
