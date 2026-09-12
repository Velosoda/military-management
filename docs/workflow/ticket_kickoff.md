# Ticket kickoff and shared understanding

At completion, follow [the PR handoff procedure](pr_handoff.md) for change explanations, developer API examples, manual frontend testing and validation evidence.

Before each ticket, read its acceptance criteria, dependencies and relevant design sections. Identify the one ticket and briefly explain the intended result.

Per the user's updated workflow, routine foundation work proceeds without a mandatory kickoff question. Use existing decisions and engineering judgment for ordinary implementation choices. Ask only when a major technical decision, architecture conflict, or important ambiguity needs the user's input; wait before implementing work dependent on that answer.

From Epic 01 onward, clarify gameplay rules, player expectations, workflows, edge cases and concrete acceptance examples as needed before implementation. Ask open-ended questions about unresolved requirements, not questions the design documents or conversation already answer. Do not invent game rules or ask for the same decision twice.

Use one ticket per branch and PR. Mark that ticket In progress before implementation, verify its acceptance criteria before marking it Completed, and stop after that ticket. Resuming agreed work does not restart kickoff. Read-only inspection and independent work can continue while a material question is pending.

## Keep decisions in the right documents

As discussion or implementation reveals an accepted decision, check whether leaving it out would cause a future contributor to build different gameplay or incompatible systems. If so, update the relevant authoritative document as part of the owning ticket:

- **GDD:** player-facing rules, expectations, workflows and intended outcomes.
- **SDD:** architecture, boundaries, authoritative state, persistence, determinism, invariants and system contracts.
- **Both:** decisions with both gameplay and technical consequences, such as campaign calendars or one campaign per save file.

Record the decision in the relevant section before dependent implementation. Write the resulting rule and any necessary rationale, not a transcript of the conversation. Reconcile outdated wording and update backlog scope or acceptance criteria when affected. Unresolved material conflicts still require clarification; do not turn an assumption into an accepted design decision.

Minor implementation choices, refactors, formatting fixes, local debugging and routine test details generally belong in supporting documentation or ticket/PR notes. They do not need GDD/SDD entries unless they change a meaningful rule or system contract. Do not inflate the main documents with implementation history.

Before marking a ticket Completed, review the decisions made during that ticket and confirm that pertinent GDD/SDD sections match the implemented behavior. Existing authorization is sufficient to record an agreed decision; routine documentation updates do not require another approval question. Explain any remaining gameplay questions in plain language.
