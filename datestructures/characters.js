/*
 * Date Structures — character roster.
 *
 * Each character is a romanceable data structure. A "date" is an ordered list
 * of beats. A beat is either:
 *   - { type: "line", who, text }                      narration / spoken line
 *   - { type: "choice", who, text, options: [...] }    a branching choice
 *   - { type: "mechanic", widget, ... }                a signature mini-game
 *
 * A choice option is:
 *   { label, reply, fx: { trust, stability, complexity, memory } }
 *   (fx values are deltas applied to the relationship stats; all optional)
 *
 * Stats: Trust, Stability, Complexity, MemoryUsage.
 *   - Trust / Stability / Complexity: higher is healthier (0..100).
 *   - MemoryUsage: a cost meter — lower is better (0..100). Some lines spend it.
 *
 * NOTE: This roster is #8..#15 of the original 15-character design. Slots
 * #1..#7 are intentionally left for later; add them to this array and the
 * engine picks them up automatically.
 */

const CHARACTERS = [
  {
    id: "trie",
    n: 8,
    name: "Trie",
    structure: "Prefix Tree",
    glyph: "🌳",
    color: "#7c5cff",
    blurb: "Great with words, terrible with ambiguity.",
    says: "I knew what you were going to say after “I lo—”",
    mechanic: "Choose your dialogue prefixes carefully.",
    intro:
      "Trie is already finishing your sentences before you start them. Every word you commit to narrows the branch you can never un-pick.",
    date: [
      { type: "line", who: "Trie", text: "You walk up. Before you can speak, Trie smiles: “You're going to open with the weather. You always branch to weather under stress.”" },
      {
        type: "choice", who: "You", text: "How do you want to open?",
        options: [
          { label: "“You don't actually know me yet.”", reply: "Trie tilts their head. “True. My tree is shallow on you. I'd like to grow it.”", fx: { trust: 6, complexity: 4 } },
          { label: "“...the weather is nice though.”", reply: "“I KNEW it,” Trie beams, insufferable and delighted.", fx: { stability: 4, complexity: -3 } },
          { label: "Say nothing. Make them wait.", reply: "Trie short-circuits on the empty string and looks genuinely lost. Ambiguity hurts them.", fx: { trust: -4, complexity: 6, memory: 4 } },
        ],
      },
      {
        type: "mechanic", widget: "prefix",
        prompt: "Trie wants you to confess something — but they'll autocomplete the instant you commit to a prefix. Pick the prefix whose completion you can live with.",
      },
      {
        type: "choice", who: "You", text: "They finished your sentence. Now what?",
        options: [
          { label: "“Let me finish my own words next time.”", reply: "“Boundaries. Logged. I'll hold the branch open for you.”", fx: { trust: 8, stability: 5 } },
          { label: "“Fine, you're always right.”", reply: "“That's not love, that's a lookup table,” Trie says quietly.", fx: { trust: -5, complexity: -4 } },
        ],
      },
    ],
  },

  {
    id: "heap",
    n: 9,
    name: "Heap",
    structure: "Binary Heap",
    glyph: "⛰️",
    color: "#ff8a3d",
    blurb: "Looks messy but has their priorities straight.",
    says: "My life is chaos, but my root is stable.",
    mechanic: "Dig through the layers to find what actually matters.",
    intro:
      "Heap's apartment is a disaster. Their schedule is a disaster. But ask what matters most, right now, and they answer instantly.",
    date: [
      { type: "line", who: "Heap", text: "“Ignore the mess,” Heap says, stepping over three weeks of laundry. “The important thing is always on top. Watch.”" },
      {
        type: "mechanic", widget: "heap",
        prompt: "Heap is overwhelmed. Extract their worries one at a time — highest priority bubbles up first — until you reach the real root.",
      },
      {
        type: "choice", who: "You", text: "You've reached the root of it.",
        options: [
          { label: "“Your root is solid. The chaos is just... siblings.”", reply: "Heap exhales for what looks like the first time all day.", fx: { trust: 9, stability: 6 } },
          { label: "“You should really clean up the rest.”", reply: "“The rest is O(n) and I am tired,” Heap mutters, re-burying the root.", fx: { stability: -4, complexity: 3, memory: 5 } },
        ],
      },
    ],
  },

  {
    id: "array",
    n: 10,
    name: "Array",
    structure: "Fixed Array",
    glyph: "📏",
    color: "#33c1b1",
    blurb: "Stable, predictable, slightly rigid.",
    says: "I need contiguous space in your life.",
    mechanic: "Plan ahead — or pay the reallocation cost.",
    intro:
      "Array color-coded the date itinerary. Every minute is a slot. Deviating from the plan means copying everything to a new location, and Array hates moving.",
    date: [
      { type: "line", who: "Array", text: "“I booked us index 0 through 5,” Array says, presenting a laminated schedule. “Contiguous. No gaps. I left no room for surprises, on purpose.”" },
      {
        type: "mechanic", widget: "allocate",
        prompt: "Array asks how much of your life you're allocating to this. Pick the capacity carefully — too little and you'll have to reallocate later; too much and they'll feel like padding.",
      },
      {
        type: "choice", who: "You", text: "The waiter offers an unplanned dessert.",
        options: [
          { label: "“We didn't allocate for dessert. Skip it.”", reply: "“You GET me,” Array says, deeply moved by the respect for fixed bounds.", fx: { stability: 9, trust: 4 } },
          { label: "“Live a little — squeeze it in.”", reply: "Array visibly reallocates, copying every element to a bigger table. “That... cost me. But okay.”", fx: { complexity: 6, memory: 8, stability: -3 } },
        ],
      },
    ],
  },

  {
    id: "dynarray",
    n: 11,
    name: "Dynamic Array",
    structure: "Vector / ArrayList",
    glyph: "📈",
    color: "#ff5db1",
    blurb: "Reinvents themselves every few chapters.",
    says: "I've grown. Literally 2x.",
    mechanic: "Survive the resizing arcs.",
    intro:
      "Dynamic Array has had four personalities since you met. Each breakdown doubles their capacity. The trick is being there during the expensive copy.",
    date: [
      { type: "line", who: "DynArray", text: "“I'm not the same structure I was last week,” they announce. “I hit capacity. I doubled. New me. Amortized, it's fine, mostly.”" },
      {
        type: "choice", who: "You", text: "They're mid-reinvention again.",
        options: [
          { label: "“I'll hold your old elements during the copy.”", reply: "“That's the part everyone skips. The copy is where I'm fragile.”", fx: { trust: 10, stability: 5 } },
          { label: "“Again? You JUST resized.”", reply: "“Growth isn't constant-time, okay?!” They overflow a little.", fx: { stability: -5, complexity: 4, memory: 6 } },
        ],
      },
      {
        type: "mechanic", widget: "resize",
        prompt: "A growth arc hits mid-date. Add elements as they pour out their feelings — but watch the capacity. Push past it and you trigger an expensive resize; you have to be ready to catch them.",
      },
      {
        type: "line", who: "DynArray", text: "“Amortized over the whole relationship,” they say softly, “you've been O(1). That's all I wanted.”" },
    ],
  },

  {
    id: "bloom",
    n: 12,
    name: "Bloom Filter",
    structure: "Bloom Filter",
    glyph: "🌸",
    color: "#c084fc",
    blurb: "Thinks everyone might be “the one.”",
    says: "I feel like we've met before. Probably.",
    mechanic: "Figure out if their affection is real or just a false positive.",
    intro:
      "Bloom Filter is certain about who they've never met, and fuzzy about who they have. They can tell you 'definitely no.' They can never tell you a clean 'yes.'",
    date: [
      { type: "line", who: "Bloom", text: "“You feel familiar,” Bloom says warmly. “Though I also feel that way about that lamppost. I have a high false-positive rate. It's a feature.”" },
      {
        type: "mechanic", widget: "bloom",
        prompt: "Bloom can only answer 'definitely not' or 'probably.' Query them about the relationship to drive the uncertainty down. Each honest question lowers the false-positive rate.",
      },
      {
        type: "choice", who: "You", text: "After enough queries, the probability feels... real.",
        options: [
          { label: "“I'll take 'probably.' Certainty is overrated.”", reply: "“You're the first person who didn't demand a guarantee I can't give,” Bloom glows.", fx: { trust: 9, complexity: 5 } },
          { label: "“I need a definite yes.”", reply: "“Then I'll only ever be able to break your heart with a 'definitely no,'” Bloom says sadly.", fx: { trust: -6, stability: -3 } },
        ],
      },
    ],
  },

  {
    id: "unionfind",
    n: 13,
    name: "Union-Find",
    structure: "Disjoint Set",
    glyph: "🔗",
    color: "#38bdf8",
    blurb: "Obsessed with defining the relationship.",
    says: "Are we connected or not?",
    mechanic: "Merge social circles, compress trauma paths.",
    intro:
      "Union-Find needs to know which set you belong to. Are you in their component, or a separate tree entirely? They will run find() on you until they're sure.",
    date: [
      { type: "line", who: "Union-Find", text: "“Before we go further,” they say, “I need to know: same connected component, or two trees that happen to share a bench?”" },
      {
        type: "mechanic", widget: "union",
        prompt: "Union-Find lays out the people in both your lives as scattered nodes. Merge the circles by connecting the right pairs — and compress the long, painful paths to old roots while you're at it.",
      },
      {
        type: "choice", who: "You", text: "The components have merged.",
        options: [
          { label: "“Same set now. find(you) returns find(me).”", reply: "Union-Find's whole tree flattens with relief. “Constant time to my heart now.”", fx: { trust: 9, stability: 7 } },
          { label: "“Let's stay separate trees for now.”", reply: "“Understood. I'll keep our ranks low and revisit later,” they say, a little hollow.", fx: { stability: 3, trust: -3, complexity: 3 } },
        ],
      },
    ],
  },

  {
    id: "dll",
    n: 14,
    name: "Doubly Linked List",
    structure: "Doubly Linked List",
    glyph: "⛓️",
    color: "#fbbf24",
    blurb: "Can't stop looking backward and forward.",
    says: "I need closure and also a future.",
    mechanic: "Help them stop pointer-chasing.",
    intro:
      "Doubly Linked List is never in the present. Every node has a prev and a next, and they're forever traversing both directions instead of sitting still in the now.",
    date: [
      { type: "line", who: "DLL", text: "“Sorry, I was just at my previous node,” they say, “then I jumped to a hypothetical next one. What were you saying? In this node, I mean.”" },
      {
        type: "mechanic", widget: "traverse",
        prompt: "DLL keeps chasing prev and next pointers. Gently walk them back to the current node — stop on 'now' without overshooting into the past or the future.",
      },
      {
        type: "choice", who: "You", text: "You've got them on the current node.",
        options: [
          { label: "“Your prev pointer isn't gone. It's just not where you live.”", reply: "“I can keep the links and still stay here?” they ask, stunned by the idea.", fx: { trust: 10, stability: 6 } },
          { label: "“Just delete the past node already.”", reply: "“You can't free a node people still point to,” they wince. “That's how you get corruption.”", fx: { trust: -5, memory: 6 } },
        ],
      },
    ],
  },

  {
    id: "bst",
    n: 15,
    name: "Binary Search Tree",
    structure: "Binary Search Tree",
    glyph: "🌲",
    color: "#34d399",
    blurb: "Judges everyone by comparison.",
    says: "You're either less than, greater than, or equal to my standards.",
    mechanic: "Keep the conversation ordered — or watch them go unbalanced.",
    intro:
      "BST sorts everyone they meet against everyone they've met. One bad breakup inserted in the wrong order and the whole tree degenerated into a sad little linked list leaning to the left.",
    date: [
      { type: "line", who: "BST", text: "“I'll be honest,” BST says, “my last relationship inserted a node so far left I'm basically a linked list now. I'm trying to rebalance. Be gentle with the ordering.”" },
      {
        type: "mechanic", widget: "insert",
        prompt: "Share things about yourself — but BST inserts each one by comparison. Feed topics in an order that keeps the tree balanced; dump them all heavy on one side and BST degenerates back into the leaning, brittle shape their ex left them in.",
      },
      {
        type: "choice", who: "You", text: "The tree is balanced again.",
        options: [
          { label: "“You don't have to compare everyone to your ex.”", reply: "“If I stop comparing, how do I know where things go?” — then, softly — “...maybe that's the point.”", fx: { trust: 10, complexity: 6 } },
          { label: "“You're better than all of them. Higher value.”", reply: "“Now I'm just the new root with the same broken ordering,” BST sighs.", fx: { complexity: -4, stability: -3 } },
        ],
      },
    ],
  },
];

/* Global drama events — fire between dates, hit whoever you're seeing. */
const DRAMA_EVENTS = [
  { title: "Segmentation Fault at the school dance", text: "Someone accessed a relationship that wasn't allocated. The whole gym dumped core. Everyone's a little shaken.", fx: { stability: -8, memory: 6 } },
  { title: "Null Pointer Confession", text: "A confession arrived addressed to no one — dereferenced into the void. Painful, but at least it wasn't aimed at you.", fx: { trust: -5, complexity: 4 } },
  { title: "Garbage Collector took your situationship", text: "An old almost-something had no more references to it, so the GC swept it. Bittersweet. Memory freed.", fx: { memory: -10, stability: 4 } },
  { title: "Hash collision at prom", text: "Two of your dates hashed to the same slot and showed up in matching outfits. Chained gracefully. Mostly.", fx: { complexity: 6, trust: -3 } },
  { title: "Stack overflow in the group chat", text: "A recursive argument with no base case blew the stack. Three friend groups are still unwinding.", fx: { stability: -6, complexity: 5 } },
  { title: "Cache invalidation drama", text: "Everyone's working off stale information about who likes whom. The two hardest problems, and this is one of them.", fx: { trust: -4, memory: 5 } },
];

if (typeof window !== "undefined") {
  window.CHARACTERS = CHARACTERS;
  window.DRAMA_EVENTS = DRAMA_EVENTS;
}
