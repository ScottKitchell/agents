---
name: concept-driven-design
description: Makes software behaviour predictable from the shape of the product and code. Use when planning, designing, writing, refactoring or reviewing code, architecture, data models, APIs or product UI, including small fixes.
metadata:
  author: ScottKitchell
---

# Concept-Driven Design

Design for **conceptual integrity**: **what you expect is what you get**. A user should predict what an action will do from the interface, and a developer should predict where a rule lives and what changing it will affect without reading every line underneath.

## Find the existing model

Start with a concrete task. If the repo has a concept map (`CONCEPTS.md` or a `Concepts` section in `AGENTS.md`), read it first, then verify it by tracing the task through the actual UI, code, contracts and tests. Compare what people expect with what actually happens. For new work, use the requested behaviour and familiar conventions. State assumptions that affect the design.

A **concept** is a named idea with a **purpose** (why it exists), a **promise** (what people can rely on) and a **boundary** (where its responsibility ends). The **model** is the set of concepts and their relationships. Look for actions, rules and relationships as well as entities. Reuse familiar names within each context and translate deliberately between contexts.

Read the guides for the decisions you face.

- [Architecture and planning](references/architecture.md) covers ownership, data, contracts and migrations.
- [Code](references/code.md) covers implementation, refactoring, tests and code review.
- [Product and UX](references/product.md) covers navigation, screens, interaction, state and copy.

## Choose the smallest model that works

Try the existing concepts first. When two designs seem plausible, find a case where they predict different outcomes. Test each concept you introduce or change so the expectation holds:

1. **Faithful.** Does the behaviour match the promise? State the promise in one sentence, including any conditions, and check a case where it might break.
2. **Distinct.** Where does this concept’s responsibility end and another’s begin? Separate facts that can coexist when combining them would hide a valid case.
3. **Necessary.** What becomes harder to explain, predict or change if you remove this concept? If nothing does, leave it out. Separate meanings can share a file, table or screen.
4. **Composable.** Can other parts rely on this promise without knowing how it works? If every part keeps its promise and the whole can still fail, identify the missing guarantee and who should provide it.

A payment can fail while a subscription stays active. Represent those facts separately and show them together. Neither tells you when the next retry will happen. Show a retry date only when the payment system confirms one.

## Make the model visible

The **shape** sets the expectation at a glance. Use names, grouping, order and hierarchy to make the main task and the rule behind it easy to find.

When a concept changes meaning, update affected callers, tests, screens, documentation and any repo concept map in the same change. Preserve external contracts or explain how consumers will migrate. Flag any remaining mismatch and its consequences.

## Check the result

Skim the interface. Predict what changes, what stays true and where the decision is made. Verify those predictions with a focused test, a walkthrough or a trace through the code. Protect important rules with types or executable checks where practical. In review, show the specific case that breaks the promise and the smallest correction.

## Share what matters

- For a small fix, check the four qualities silently unless you find a mismatch.
- For a feature or refactor, explain the central rule and its owner in a sentence or two before editing.
- For a new area, sketch a short concept map showing each concept’s promise, boundary, code path and relationships, and offer to save it in `CONCEPTS.md` or `AGENTS.md` if the repo does not keep one yet.

Ask before proceeding when unresolved alternatives would materially change product behaviour, compatibility or scope. Honour decisions the user has already made.

Introduce important concepts in **bold** using the team's names. Give the established term when the user describes it indirectly. When structure changes, explain what moved and how the pieces relate.
