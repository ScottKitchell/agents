---
name: note
description: Records an idea in a document the user chooses, such as a local file or a Notion page. Use when the user asks to note, jot down, or save an idea or thought. Not for writing up meetings or drafting documents.
argument-hint: '[idea] [in document]'
metadata:
  author: ScottKitchell
---

# Note

1. **Find the idea.** Use the one in the user's request. If they point at the conversation ("note that"), use the idea they mean. Ask only if you can't tell which.
2. **Find the document.** Use the one the user names, otherwise the one they last chose for notes in this conversation, project instructions, or agent memory. If there is none, ask where to put it, and save the answer to agent memory as their notes document if you have one. A document named for a single note doesn't replace the saved one. Create a missing document only if the user asked for a new one or confirms.
3. **Write the note.** Use the surrounding conversation to work out the core of the idea, then write it as one short point that will make sense on its own later. Build it around the user's own distinctive words and phrases, which help them pick the thought back up.
4. **Add it.** Read the document first and match its format and order. If it has no pattern to follow, append a bullet to the end: `- Idea. [YYYY-MM-DD]`. Leave everything else in the document unchanged.
5. **Confirm.** Check the note saved, then reply with one line: what you noted and a link to the document. If you can't reach the document, say so and give the user the note text; don't save it somewhere else.

Capture the user's idea without adding your own, evaluating it, or acting on it, then return to whatever was in progress.
