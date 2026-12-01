# Request
Write a README for the top of my photo-kit repo that explains what it is and lists what's in it.

I want it to say I keep this repo so my photography gets better over time, not worse. Camera auto modes and one-tap filters give you flat, samey photos by default, and if you lean on them long enough you stop learning to see light at all. This repo is how I try to avoid that, for me and anyone else who wants it.

# Source material
Repo contents:
- `presets/` holds six editing presets, each with a short notes file:
  - `low-sun`: warms and lifts shadows for golden-hour shots without crushing the sky. Notes explain what each slider is doing so you can redo it by hand.
  - `overcast-contrast`: adds local contrast to grey-day photos instead of a global punch.
  - `street-mono`: black-and-white conversion that keeps skin tones separated from backgrounds.
  - `night-neon`: tames mixed street lighting and keeps signage readable.
  - `film-check`: a deliberately ugly preset that exaggerates exposure mistakes so you can spot them, then turn it off.
  - `honest-skin`: minimal portrait correction with no smoothing; only on request, the notes say "use when the light was bad, not to fix faces".
- `checklists/field-checklist.md`: a one-page checklist to run before a shoot (light direction, metering mode, what the photo is about).
- `essays/`: a longer piece on "shooting manual for a month" plus two unfinished blog drafts.
- `exercises/`: weekly shooting assignments, each with a constraint (one lens, one colour, no zoom).
- Presets work in any editor that reads `.xmp` sidecar presets.
- Install: copy the `presets/` folder into your editor's preset directory, or run `npx photo-kit add <owner>/photo-kit` to pick which presets to import.

# Reader
Other hobbyist photographers who land on the public repo, plus the owner coming back to it.

# What the user actually accepted
```markdown
# Photo kit

Presets, checklists and exercises I use to get better at photography over time, not worse.

By default, auto modes and one-tap filters give you flat, samey photos. If you're not careful, they also stop you learning to see light. This repo is my attempt to prevent that for myself and anyone else who finds it useful. Each preset comes with notes on what it's doing, so you understand the edit instead of just applying it.

Everything here works in any editor that reads `.xmp` presets.

## Presets

| Preset | What it does |
| --- | --- |
| low-sun | Warms golden-hour shots and lifts shadows without crushing the sky. |
| overcast-contrast | Adds local contrast to grey-day photos instead of a global punch. |
| street-mono | Converts to black and white while keeping skin separate from the background. |
| night-neon | Tames mixed street lighting and keeps signs readable. |
| film-check | Exaggerates exposure mistakes so you can spot them, then turn it off. |
| honest-skin | Light portrait correction with no smoothing, for when the light was bad. |

## Other resources

- `checklists/field-checklist.md`: a one-page checklist to run before a shoot.
- `exercises/`: weekly shooting assignments, each with one constraint.
- `essays/`: a longer write-up on shooting manual for a month, plus draft blog posts.

## Installing

Run this and pick the presets you want:

    npx photo-kit add <owner>/photo-kit
```

User feedback: the intro (title line, two short paragraphs, compatibility line) was accepted unchanged, including the writer's added sentence about the notes, which the writer flagged as optional. The only revision was swapping the manual install steps for the one-line CLI command.
