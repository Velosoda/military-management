## Scope

User-requested documentation organization, separate from the completed SQLite ticket. No backlog ticket status changes.

## Summary

Group 18 supporting guides into development, frontend, persistence, testing, workflow and audits directories. Add a documentation index and update links in the README, engineering guidance, guides and historical PR writeups.

## Validation

- Verified all 52 relative Markdown links and checked for stale root-level documentation paths.
- Formatting and `git diff --check` passed.
- Authoritative design documents and backlog contents are unchanged.

## How to review

Open `docs/README.md` and follow the topic links. Production code and behavior are unchanged; application tests/builds were not rerun for file moves and link updates.
