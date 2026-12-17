# Difference

Difference is a lens for understanding how anything gets from where it is to where it's going. Compare the end situation with the starting situation, and the difference between them is the action, or set of actions, that gets you there.

People and teams do this all the time, consciously when they plan and subconsciously when they act. That's why the lens travels: strategy, design, engineering, marketing, and improvement work are all ways of closing a difference between two situations.

## The model

The model has three parts:

- **Situation**: a state of things at some point, such as where a product, team, codebase, or person is now or will be.
- **Action**: what changes one situation into another.
- **Difference**: the gap between two situations. Naming the difference names the action, and naming an action implies the situations either side of it.

Situations and actions form a **graph**: situations are the nodes and actions are the edges. A plan is a path through it from the current situation to the end situation.

## Progressive clarification

The graph is never fully known. Detail falls away with distance: the current situation and the next action can be sharp, while the end situation and the path to it are broad. That's an accurate reflection of uncertainty, not a flaw in the plan.

Any situation or action can be broken into finer situations and actions, without limit. "Win the market" breaks into situations like "trusted by one segment", and the action between two of them breaks into its own smaller steps. Clarify only what you need to act or decide now, and clarify the rest as you get closer and learn more.

```mermaid
flowchart LR
  A["Now<br/>(sharp)"] --> B["Next situation<br/>(clear)"]
  B --> C["Later situation<br/>(rough)"]
  C -.-> D["End situation<br/>(broad)"]
  B -. "breaks into" .-> B1["finer situations<br/>and actions"]
```

As you move, the current situation changes, so you look again at where you are and recompute the difference. The plan is a living graph, not a fixed route.

## Using it as a lens

The model is useful because it says what a sound plan or explanation must contain. That makes it both critical and generative.

**To criticise**, look for what the model says should be there and isn't:

- Activity with no stated end situation. What difference is it closing?
- An end situation with no path. What action bridges the gap?
- A vague next step. The nearest part of the graph should be the sharpest.
- A detailed far future. Precision far out usually hides guesses.
- A starting situation that's assumed, not observed. A wrong "now" makes every difference wrong.

**To discover**, use what the model supports:

- Work backwards from the end situation to find the intermediate situations that must hold.
- Break a stuck action into smaller situations until one is obvious.
- Explain behaviour, your own or other people's, by asking what difference they're trying to close.

## Across domains

| Domain | Situation | Action |
| --- | --- | --- |
| Strategy | Current and desired position | Coherent moves that shift position |
| Psychology | Perceived state against a goal | Behaviour that reduces the gap |
| Engineering | Current and target system | Changes, migrations, releases |
| Design | User's current experience and the one they want | The product changes that get them there |
| Marketing | What the audience believes and does now, and what you want | Messages and channels that shift belief |
| Improvement | Current and target performance | Experiments and process changes |

## Related ideas

Difference unifies several established ideas:

- **Means-ends analysis** (Newell and Simon): solve a problem by finding the difference between the current and goal state, applying an operator that reduces it, and recursing on subgoals. This is the closest match to the core of Difference.
- **Control theory of self-regulation** (Carver and Scheier): behaviour as a hierarchy of feedback loops, each comparing a perceived state with a reference value and acting to reduce the discrepancy. This is the psychological side: people run Difference without thinking about it.
- **Rolling wave planning and progressive elaboration** (project management): plan near-term work in detail and later work broadly, refining as information arrives. This is the progressive clarification side.

What Difference adds is one lens that holds all three: the difference itself defines the action, the graph decomposes without limit, and detail tracks certainty.

## Limits

- **Unclear end situations.** When the goal can't be known yet, starting from what you have and seeing what it can become may work better. Sarasvathy's research on entrepreneurs calls this **effectuation**, in contrast to goal-first **causation**. In Difference terms, the end situation stays broad until early actions reveal it.
- **Detours.** Sometimes you must move away from the end situation to reach it. Greedily shrinking the difference at each step can trap you in a local best.
- **Moving targets.** The end situation can change while you travel. Re-observe both ends, not just where you are.
- **Unmeasured differences.** A difference only covers what you chose to describe. Side effects outside that description still happen.

## Sources

- [Means-ends analysis](https://www.britannica.com/topic/means-ends-analysis) and [General Problem Solver](https://britannica.com/science/General-Problem-Solver), Britannica.
- Carver and Scheier, [Discrepancy-reducing feedback processes in behavior](https://www.cambridge.org/core/books/abs/on-the-selfregulation-of-behavior/discrepancyreducing-feedback-processes-in-behavior/83D4C85CAE4AD3B22D7D7F7A64F65161), *On the Self-Regulation of Behavior*.
- [Rolling-wave planning](https://en.wikipedia.org/wiki/Rolling-wave_planning) and [Progressive elaboration](https://www.projectmanagement.com/wikis/295452/Progressive-Elaboration).
- Sarasvathy, [Effectuation](https://www.cambridge.org/core/elements/effectuation/1E91EFA3C3E88C752B65715F9C176639), Cambridge Elements.
