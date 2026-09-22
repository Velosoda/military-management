# Documentation

Start with the authoritative [game design](build/Military_Management_Game_Design_Document.md), [software design](build/Military_Management_Software_Design_Document.md), and [backlog](build/Military_Management_MVP1_Development_Backlog.md).

| Directory                       | Contents                                                                  |
| ------------------------------- | ------------------------------------------------------------------------- |
| [build](build/)                 | Authoritative design documents and implementation backlog                 |
| [development](development/)     | Desktop development, hot reload and offline startup                       |
| [frontend](frontend/)           | React standards, navigation, game components, icons and utility libraries |
| [persistence](persistence/)     | SQLite architecture, migrations, transactions and database commands       |
| [testing](testing/)             | Coverage policy, interaction testing and SQLite test fixtures             |
| [workflow](workflow/)           | Ticket kickoff, branching and PR conventions                              |
| [audits](audits/)               | Project findings, decisions and historical validation                     |
| [pull_requests](pull_requests/) | Ticket-specific PR descriptions and validation records                    |

Common starting points:

- [Full-stack walkthrough and personnel-table example](development/full_stack_walkthrough.md)

- [Desktop development](development/desktop_development.md)
- [React standards](frontend/react_standards.md)
- [Persistence source layout](persistence/source_layout.md)
- [Database bootstrap and doctor](persistence/database_bootstrap.md)
- [Testing standards](testing/testing_standards.md)
- [Generate configurable scenario saves](testing/scenario_saves.md)
- [Ticket workflow](workflow/ticket_kickoff.md)
- [Project audit](audits/project_audit.md)

Place new supporting guides in the relevant topic directory. Keep authoritative design documents in `build/` and ticket writeups in `pull_requests/`. The root [engineering contract](../AGENTS.md) and [documentation guidance](AGENTS.md) continue to apply.
