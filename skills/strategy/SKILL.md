---
name: strategy
description: Helps with one strategic decision or an ongoing company, team, or personal strategy. Use for go-to-market, roadmaps, prioritisation, OKRs, career direction, or revisiting a strategy. For choosing direction and commitments.
argument-hint: '[company, team, or personal strategy question]'
metadata:
  author: ScottKitchell
---

# Strategy

Run the workflow in [WORKFLOW.md](WORKFLOW.md) only when the user has chosen it. Check these in order and act on the first that applies:

1. The user asked for this skill by name or command: read and follow `WORKFLOW.md`.
2. The user already opted in for this area: read and follow `WORKFLOW.md`. Look for a strategy record covering it, at a location given in the user's message, project instructions, or agent memory, or for a note there recording their choice to use this skill. An earlier session on the topic doesn't count on its own.
3. No one can answer, as in a scheduled or automated run: help without the workflow.
4. Otherwise, offer to work through the decision together or develop an ongoing strategy with a record, whichever fits the request. When strategy is the main request, offer before starting. When it's incidental, as in sorting a backlog, help normally and offer at the end. On yes, read and follow `WORKFLOW.md`. On no, help without it and don't offer it again for this topic this session.
