---
name: concept-driven-design
description: Makes software behaviour predictable from the shape of the product and code. Use when planning, designing, writing, refactoring or reviewing code, architecture, data models, APIs or product UI, including small fixes.
metadata:
  author: ScottKitchell
---

# Concept-Driven Design

**Concept-driven design means people can guess how something works, and be right.**

1. **Simplicity: choose the fewest ideas that predict what happens.** First understand what actually happens. Read the repo's concept map if it has one. Merge ideas when the difference never matters. Split them when merging would make someone guess wrong.
2. **Clarity: make each idea obvious.** Its name, form and place should show what it does, what it owns and how it relates to other ideas. Hide what people don't need to know to use it.
3. **Coherence: make the whole system predictable.** Understanding one part should help people predict how the rest works. The product, code, data and docs should all tell the same story.

**Test it:** Guess from the outside, then check. Predict what happens, what stays the same and where you'd make a change. When the guess is wrong, fix the idea, its shape or its behaviour before adding an explanation.

For anything beyond a small, local change, read the relevant guides.

- [Architecture](references/architecture.md) for system boundaries, ownership, contracts and concept maps.
- [Code](references/code.md) for abstractions, interfaces, implementation and review.
- [Product and UX](references/product.md) for user journeys, interactions and information hierarchy.
