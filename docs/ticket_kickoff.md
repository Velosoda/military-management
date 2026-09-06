# Ticket kickoff and shared understanding

Before implementing a new ticket, read its acceptance criteria, dependencies, and relevant GDD/SDD sections. Identify the one ticket being proposed and summarize the intended result in plain language.

Ask the user a short, open-ended clarification question before implementation. For small foundation work, one question can cover expectations and constraints. For game features, discuss the player's intended workflow, the important decisions and information, and a concrete success example. Ask only what remains unanswered by the design documents and conversation; carry forward decisions already made.

Useful prompts, adapted to the ticket rather than sent as a mandatory questionnaire:

- What should the player be able to accomplish with this feature, and how do you picture them using it?
- What should they see before and after the action, and which failure or edge cases matter for this first version?
- What would make this ticket feel complete to you, and what should we deliberately leave for later?

Wait for the user's response before dependent implementation. Read-only research, repository inspection, and identifying design conflicts may continue while waiting. A generic request to move to the next ticket does not replace this kickoff; a detailed instruction that already answers the relevant questions does. Do not ask for the same decision again or require a second confirmation when the reply already establishes scope.

After the response, briefly restate the agreed outcome, boundaries, and acceptance example, then proceed. If a material design choice remains unanswered, ask a focused follow-up. Record decisions in the ticket's implementation/PR notes, and explicitly update authoritative documents when an approved decision changes them. Do not invent game rules to fill a gap.

Use one branch and one PR per ticket. Set only that ticket to `In progress` when beginning its work; mark it `Completed` only after its agreed acceptance criteria pass. Stop after that ticket. An interruption or continuation resumes the agreed work without restarting the kickoff.
