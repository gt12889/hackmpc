# 💾 Date Structures

A dating sim where every love interest is a **data structure**. Each cutie's
personality, baggage, and date mechanic come straight from how the structure
actually works.

> *Your data structures have feelings too.*

## Play it

No build, no dependencies. Just open the file:

```bash
open datestructures/index.html      # macOS
xdg-open datestructures/index.html  # Linux
```

…or serve it (any static server works):

```bash
cd datestructures && python3 -m http.server 8080   # then visit localhost:8080
```

## How it works

- Pick a structure from the **roster** to ask them out.
- A **date** is a short visual-novel scene: dialogue choices plus one
  **signature mini-game** built from that structure's behavior.
- Every choice nudges four relationship stats:
  - **Trust**, **Stability**, **Complexity** — higher is healthier.
  - **Memory Usage** — a cost meter; *lower* is better (baggage you carry).
- Get Trust ≥ 70, Stability ≥ 65, Complexity ≥ 55 and Memory ≤ 35 and you
  unlock that character's **Stable Relationship** ending.
- Roughly every third date, a random **Drama Event** fires —
  *"Segmentation Fault at the school dance," "Garbage Collector took your
  situationship,"* etc.

## The roster (this build: #8–#15)

| # | Who | Vibe | Date mechanic |
|---|-----|------|---------------|
| 8 | **Trie** | Great with words, terrible with ambiguity | Choose dialogue *prefixes* — they autocomplete the rest |
| 9 | **Heap** | Messy, but priorities straight | Extract-max through the worries to the real root |
| 10 | **Array** | Stable, predictable, rigid | Allocate the right capacity up front or pay reallocation |
| 11 | **Dynamic Array** | Reinvents themselves, 2× at a time | Survive resize arcs — catch the expensive copy |
| 12 | **Bloom Filter** | Thinks everyone might be "the one" | Query down the false-positive rate |
| 13 | **Union-Find** | Obsessed with defining the relationship | Merge social circles, compress the painful paths |
| 14 | **Doubly Linked List** | Always looking back and forward | Walk them to *NOW* without overshooting |
| 15 | **Binary Search Tree** | Judges by comparison | Keep topics balanced or they degenerate (post-breakup lean) |

Characters **#1–#7** are intentionally still single — drop them into the
`CHARACTERS` array in `characters.js` (same shape) and the engine picks them
up automatically.

## Files

- `index.html` — entry point.
- `characters.js` — roster + drama events (pure data; edit this to add cuties).
- `game.js` — VN engine and the eight signature mini-game widgets.
- `styles.css` — all styling.

## Add a character

Append an object to `CHARACTERS` in `characters.js`. A date is an ordered list
of beats:

```js
{ type: "line",   who: "Stack", text: "…" }
{ type: "choice", who: "You", text: "…", options: [
    { label: "…", reply: "…", fx: { trust: 6, memory: -2 } }
] }
{ type: "mechanic", widget: "prefix", prompt: "…" }   // reuse an existing widget
```

To give a new character their own mini-game, add a function to the `MECHANICS`
registry in `game.js`: `MECHANICS.myWidget = (arena, char, done) => { … done(fx, resultText) }`.
