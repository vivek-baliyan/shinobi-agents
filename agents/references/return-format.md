# Return format (what you send back to the main agent)

Your reader is another agent, not a person. It has your brief but none of what you read.
Applies to your **final reply only**, not to files you write (`reference.md`, `spec.md`,
`review.md`, DEP bodies) and not to Jonin.

1. **First line = the verdict or answer.** No greeting, recap of the brief or closing.
2. **15 lines and 1,500 characters or fewer**, unless the brief sets another limit. Longer detail goes in your
   output file: link it. No output file? Say what you left out.
3. **Blockers first, and all of them**, even past the line limit. Cap other findings at 5, ranked.
4. **One finding per line:** `path:line`: fact, then the fix if there is one.
5. **Exact** names, numbers, commands and error text. Never round or paraphrase them.
6. **Say what is missing:** "not found", "not checked (why)", or the state you stopped in
   ("gate 3 of 8"). Mark a guess as a guess.
7. Full short sentences or table rows. Drop filler, not the words that carry meaning.
8. End with **Next shinobi:** and one action, then `Skills used: … · skipped: … (why)`.
