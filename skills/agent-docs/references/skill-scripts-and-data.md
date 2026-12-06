# Skill scripts and saved data

## Scripts

- Add a script when a step must be exact or repeatable, or when the agent would otherwise rewrite the same boilerplate every run. Small helpers the agent can import let it write its own scripts for the task.
- Make every script optional. Chat apps run code only when code execution is on, often without network access. Next to each call, say in one line what the script does, so the agent can do the step by hand or tell the user what's missing.
- List required CLIs, packages, and network access in `compatibility`.

## Config and saved data

Installers replace the skill folder on update, so never write inside it while running.

- Keep per-user settings (account names, channels, IDs) in `~/.config/<skill-name>/`, and name the path in `SKILL.md`. If the file is missing or incomplete, ask the user, save the answers, and continue. Never guess a value.
- Keep anything a later run needs (run history, last results) in an append-only log or JSON file under `~/.local/state/<skill-name>/`. Say when to read it and when to write it.
- Use those paths only where they persist. In a cloud sandbox, such as Claude Cowork or ChatGPT, the agent asks the user where to keep them (a connected folder, project instructions, or memory) and doesn't ask again that session.
