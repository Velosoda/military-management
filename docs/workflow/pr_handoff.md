# PR handoff and learning guide

Before completing a ticket, prepare its writeup in `docs/pull_requests/` using the canonical [PR template](../../.github/PULL_REQUEST_TEMPLATE.md). Keep the published PR description in sync with that writeup. Write for a contributor who wants to understand the change and build on it without having followed the conversation.

## Explain what changed

Lead with the problem and resulting behavior. Explain the important changes and why they matter, with a before/after example when helpful. Link the main implementation files and supporting documentation. Describe relevant boundaries and limitations, including what the ticket does not yet expose through an application command or UI. Scale the detail to the change; a list of filenames alone is not an explanation.

## Show how to use developer APIs

For new or changed APIs that a contributor can build on, include a minimal example with actual imports or module paths, setup, representative inputs, invocation and expected output or state change. Explain where the example belongs: a test, scenario factory, application service or supported command. Do not imply that an internal API is callable from a terminal or frontend when no bridge exists.

Explain relevant validation errors, transaction requirements, persistence effects and cleanup. Use isolated test data for examples that write to storage. Prefer one useful happy-path example and a meaningful failure case over an exhaustive reference. Link a longer guide or existing test when that keeps the PR readable.

Check examples against the current implementation and run them through an appropriate existing test or tool when practical. State whether an example was executed or reviewed against code; never present pseudocode or a planned API as working code. Do not add production entry points or new APIs solely to make an example runnable.

## Give frontend manual testing steps

For observable frontend changes, provide a short numbered procedure:

1. State prerequisites, the branch/build and any required seed, fixture or development data.
2. Give the launch command from the repository root, normally `corepack pnpm dev` for the canonical Tauri environment.
3. Describe the exact screen, navigation path, controls and inputs to use.
4. Pair each meaningful action with its expected visible result. Include relevant empty, validation, error, keyboard or reload behavior when affected by the change.
5. Explain any saved-data effects and how to repeat the check safely. Do not require a destructive reset as routine setup.

Use the labels actually displayed in the UI. Explain browser-only limitations if it is used. If the ticket has no UI, say so and provide the relevant API or automated check instead of inventing a manual workflow.

## Record evidence and hand back the work

Separate checks actually executed and their results from suggested reviewer steps. Record failures or checks not run honestly; automated coverage does not imply a manual Tauri check was performed. For documentation-only changes, applicable formatting and content/link review are enough.

Before marking the ticket Completed, check its acceptance criteria and confirm that its usage and QA instructions match the final code. In the final response, link the PR or writeup, summarize the outcome and validation, and point to the examples/manual procedure so the user can learn from and test the work. This handoff is part of the ticket, not a reason to start another implementation ticket.

## Concise learning handoff

At ticket completion, also give a short conversational summary: what we built,
what it enables, and what the user critically needs to know (including current
limits and manual testing availability). Identify the main code entry point when
it helps the user understand or extend the application. Keep detailed API and QA
examples in the ticket Markdown; the conversational summary should explain the
system rather than only report filenames and test counts.
