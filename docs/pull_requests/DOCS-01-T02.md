## Ticket

- DOCS-01-T02 — Make PR handoffs teach usage and testing

## Summary

PRs must help contributors understand and build on completed work. The agent contract, completion workflow and PR template now require change explanations, applicable API examples and reproducible frontend testing instructions.

## What I changed

- Added [the handoff procedure](../workflow/pr_handoff.md), including example setup, expected results, relevant failure cases and clear boundaries for APIs that are not exposed to the UI yet.
- Linked that procedure from the root agent contract and ticket workflow.
- Expanded the canonical PR template to separate usage examples, reviewer QA steps and checks actually performed. Previously, its generic QA section did not explicitly require these distinctions.
- Added this documentation ticket to the backlog without changing existing ticket statuses. No gameplay or architecture rule changed, so no GDD/SDD update is needed.

## How to use / API examples

- When finishing a ticket, copy `.github/PULL_REQUEST_TEMPLATE.md` to `docs/pull_requests/<ticket-id>.md` and fill it using the handoff procedure. Use that writeup as the published PR body.
- For an API change, show a real call with its setup and expected result, or link a verified example in supporting documentation. For a frontend change, give exact navigation and expected visible behavior.
- This ticket introduces no runtime API or UI; a code example is not applicable.

## How to test / QA

1. Read the agent contract's PR handoff rule and follow its link to the procedure.
2. Compare the procedure with the PR template: both should require usage guidance where applicable, frontend actions with expected results, and honest validation evidence.
3. Check that the kickoff workflow links to the same completion procedure. No application launch is needed for this documentation-only change.

## Validation performed

- Reviewed the instructions and relative links for consistency; checked the documented root launch command against `package.json`.
- Prettier passed for all five workflow/template/writeup files; `git diff --check` passed. The backlog edit adds one ten-column ticket row and preserves existing rows.
- Runtime tests and manual Tauri testing are not applicable; no application code changed.

## Artifacts

- `docs/workflow/pr_handoff.md`

## Checklist

- [ ] Tests added / updated — no runtime change
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation — documentation workflow only
- [ ] Build verified on clean environment — no build run for this documentation-only change

## Related Tickets

- DOCS-01-T01 — build documentation maintenance
