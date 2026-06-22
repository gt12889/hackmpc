/*
 * Date Structures — engine.
 * No build step, no dependencies. Open index.html and play.
 *
 * Flow:  roster  →  date (sequence of beats)  →  date summary  →  roster
 *        a random Drama Event may fire between dates.
 *
 * Each romanceable structure tracks its own relationship stats. Mechanics
 * (the signature mini-games) live in the MECHANICS registry; each renders into
 * a container and calls done({fx}, resultText) when the player finishes.
 */

(function () {
  "use strict";

  const STAT_KEYS = ["trust", "stability", "complexity", "memory"];
  const STAT_META = {
    trust: { label: "Trust", good: "high", hint: "Do they believe you?" },
    stability: { label: "Stability", good: "high", hint: "Will this hold under load?" },
    complexity: { label: "Complexity", good: "high", hint: "Depth of what you share." },
    memory: { label: "Memory Usage", good: "low", hint: "Baggage you're both carrying." },
  };

  // ---- per-character relationship state -----------------------------------
  const bonds = {}; // id -> { trust, stability, complexity, memory, dates, committed }
  function bond(id) {
    if (!bonds[id]) bonds[id] = { trust: 30, stability: 30, complexity: 20, memory: 20, dates: 0, committed: false };
    return bonds[id];
  }

  let datesPlayed = 0; // global counter, drives drama-event cadence

  // ---- tiny DOM helpers ----------------------------------------------------
  const $ = (sel) => document.querySelector(sel);
  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

  const stage = () => $("#stage");

  // ===========================================================================
  // ROSTER
  // ===========================================================================
  function renderRoster() {
    const s = stage();
    clear(s);
    s.appendChild(buildHeaderHome());

    const grid = el("div", "roster");
    CHARACTERS.forEach((c) => {
      const b = bond(c.id);
      const card = el("button", "card");
      card.style.setProperty("--accent", c.color);
      if (b.committed) card.classList.add("committed");

      const top = el("div", "card-top");
      top.appendChild(el("span", "glyph", c.glyph));
      const nameWrap = el("div", "card-names");
      nameWrap.appendChild(el("div", "card-name", c.name));
      nameWrap.appendChild(el("div", "card-struct", c.structure));
      top.appendChild(nameWrap);
      top.appendChild(el("span", "card-num", "#" + c.n));
      card.appendChild(top);

      card.appendChild(el("p", "card-blurb", c.blurb));
      const quote = el("p", "card-quote", "“" + c.says + "”");
      card.appendChild(quote);

      const meterRow = el("div", "card-meters");
      meterRow.appendChild(miniMeter("Trust", b.trust, false));
      meterRow.appendChild(miniMeter("Stab", b.stability, false));
      meterRow.appendChild(miniMeter("Cplx", b.complexity, false));
      meterRow.appendChild(miniMeter("Mem", b.memory, true));
      card.appendChild(meterRow);

      const foot = el("div", "card-foot");
      foot.appendChild(el("span", "card-mech", "❤ " + c.mechanic));
      const status = b.committed ? "💞 committed" : b.dates ? `${b.dates} date${b.dates > 1 ? "s" : ""}` : "ask out →";
      foot.appendChild(el("span", "card-status", status));
      card.appendChild(foot);

      card.addEventListener("click", () => startDate(c));
      grid.appendChild(card);
    });
    s.appendChild(grid);

    s.appendChild(el("p", "tease", "Slots #1–#7 are still single. (This build romances #8–#15.)"));
  }

  function buildHeaderHome() {
    const h = el("div", "home-head");
    h.appendChild(el("h1", "title", "Date Structures"));
    h.appendChild(el("p", "subtitle", "A dating sim where every cutie is a data structure. Pick who to ask out."));
    return h;
  }

  function miniMeter(label, val, lowerIsBetter) {
    const wrap = el("div", "mini");
    wrap.appendChild(el("span", "mini-label", label));
    const bar = el("div", "mini-bar");
    const fill = el("div", "mini-fill");
    fill.style.width = clamp(val) + "%";
    fill.classList.add(meterTone(val, lowerIsBetter));
    bar.appendChild(fill);
    wrap.appendChild(bar);
    return wrap;
  }
  function meterTone(val, lowerIsBetter) {
    const healthy = lowerIsBetter ? 100 - val : val;
    if (healthy >= 66) return "tone-good";
    if (healthy >= 33) return "tone-mid";
    return "tone-bad";
  }

  // ===========================================================================
  // DATE FLOW
  // ===========================================================================
  let active = null; // { char, beats, idx, gained }

  function startDate(c) {
    active = { char: c, beats: c.date, idx: 0, gained: { trust: 0, stability: 0, complexity: 0, memory: 0 } };
    const s = stage();
    clear(s);
    s.appendChild(dateChrome(c));
    showIntro(c);
  }

  function dateChrome(c) {
    const bar = el("div", "date-head");
    bar.style.setProperty("--accent", c.color);
    const back = el("button", "ghost-btn", "‹ leave");
    back.addEventListener("click", renderRoster);
    bar.appendChild(back);
    const id = el("div", "date-id");
    id.appendChild(el("span", "date-glyph", c.glyph));
    id.appendChild(el("span", "date-name", c.name));
    id.appendChild(el("span", "date-struct", c.structure));
    bar.appendChild(id);
    bar.appendChild(statTray(c.id));
    return bar;
  }

  let trayRef = null;
  function statTray(id) {
    const b = bond(id);
    const tray = el("div", "stat-tray");
    STAT_KEYS.forEach((k) => {
      const m = STAT_META[k];
      const cell = el("div", "stat-cell");
      cell.title = m.hint;
      cell.appendChild(el("span", "stat-k", m.label));
      const bar = el("div", "stat-bar");
      const fill = el("div", "stat-fill");
      fill.dataset.k = k;
      fill.style.width = clamp(b[k]) + "%";
      fill.classList.add(meterTone(b[k], k === "memory"));
      bar.appendChild(fill);
      cell.appendChild(bar);
      tray.appendChild(cell);
    });
    trayRef = { id, tray };
    return tray;
  }
  function refreshTray() {
    if (!trayRef) return;
    const b = bond(trayRef.id);
    trayRef.tray.querySelectorAll(".stat-fill").forEach((f) => {
      const k = f.dataset.k;
      f.style.width = clamp(b[k]) + "%";
      f.className = "stat-fill " + meterTone(b[k], k === "memory");
    });
  }

  function panel() {
    let p = $("#panel");
    if (!p) {
      p = el("div", "panel");
      p.id = "panel";
      stage().appendChild(p);
    }
    clear(p);
    return p;
  }

  function showIntro(c) {
    const p = panel();
    p.appendChild(el("p", "speaker accent", c.name + " — " + c.structure));
    p.appendChild(el("p", "narration", c.intro));
    const go = el("button", "primary-btn", "Begin the date →");
    go.addEventListener("click", () => runBeat(0));
    p.appendChild(go);
  }

  function applyFx(id, fx, accumulate) {
    if (!fx) return;
    const b = bond(id);
    STAT_KEYS.forEach((k) => {
      if (fx[k] != null) {
        b[k] = clamp(b[k] + fx[k]);
        if (accumulate) active.gained[k] += fx[k];
      }
    });
    refreshTray();
  }

  function runBeat(i) {
    if (!active) return;
    active.idx = i;
    if (i >= active.beats.length) return endDate();
    const beat = active.beats[i];
    if (beat.type === "line") return renderLine(beat, i);
    if (beat.type === "choice") return renderChoice(beat, i);
    if (beat.type === "mechanic") return renderMechanic(beat, i);
    runBeat(i + 1);
  }

  function renderLine(beat, i) {
    const p = panel();
    if (beat.who) p.appendChild(el("p", "speaker accent", beat.who));
    p.appendChild(el("p", "narration", beat.text));
    const next = el("button", "primary-btn", i + 1 >= active.beats.length ? "Wrap up →" : "Next →");
    next.addEventListener("click", () => runBeat(i + 1));
    p.appendChild(next);
  }

  function renderChoice(beat, i) {
    const p = panel();
    if (beat.who) p.appendChild(el("p", "speaker", beat.who));
    p.appendChild(el("p", "prompt-text", beat.text));
    const opts = el("div", "options");
    beat.options.forEach((opt) => {
      const btn = el("button", "option-btn", opt.label);
      btn.addEventListener("click", () => {
        applyFx(active.char.id, opt.fx, true);
        opts.querySelectorAll("button").forEach((b) => (b.disabled = true));
        btn.classList.add("chosen");
        const reply = el("div", "reply");
        reply.appendChild(el("p", "reply-text", opt.reply));
        reply.appendChild(fxChips(opt.fx));
        const next = el("button", "primary-btn", i + 1 >= active.beats.length ? "Wrap up →" : "Continue →");
        next.addEventListener("click", () => runBeat(i + 1));
        reply.appendChild(next);
        p.appendChild(reply);
      });
      opts.appendChild(btn);
    });
    p.appendChild(opts);
  }

  function fxChips(fx) {
    const wrap = el("div", "chips");
    if (!fx) return wrap;
    STAT_KEYS.forEach((k) => {
      if (fx[k] == null || fx[k] === 0) return;
      const good = k === "memory" ? fx[k] < 0 : fx[k] > 0;
      const chip = el("span", "chip " + (good ? "chip-up" : "chip-down"));
      chip.textContent = `${STAT_META[k].label} ${fx[k] > 0 ? "+" : ""}${fx[k]}`;
      wrap.appendChild(chip);
    });
    return wrap;
  }

  function renderMechanic(beat, i) {
    const p = panel();
    p.appendChild(el("p", "speaker accent", "❤ " + active.char.mechanic));
    p.appendChild(el("p", "prompt-text", beat.prompt));
    const arena = el("div", "arena");
    p.appendChild(arena);
    const widget = MECHANICS[beat.widget] || MECHANICS._fallback;
    widget(arena, active.char, (fx, resultText) => {
      applyFx(active.char.id, fx, true);
      const res = el("div", "reply");
      if (resultText) res.appendChild(el("p", "reply-text", resultText));
      res.appendChild(fxChips(fx));
      const next = el("button", "primary-btn", i + 1 >= active.beats.length ? "Wrap up →" : "Continue →");
      next.addEventListener("click", () => runBeat(i + 1));
      res.appendChild(next);
      p.appendChild(res);
    });
  }

  // ===========================================================================
  // END OF DATE — summary, ending check, drama
  // ===========================================================================
  function endDate() {
    const c = active.char;
    const b = bond(c.id);
    b.dates += 1;
    datesPlayed += 1;

    const p = panel();
    p.appendChild(el("h2", "summary-title", "Date with " + c.name + " — complete"));

    const g = active.gained;
    const recap = el("div", "chips big-chips");
    let any = false;
    STAT_KEYS.forEach((k) => {
      if (g[k] === 0) return;
      any = true;
      const good = k === "memory" ? g[k] < 0 : g[k] > 0;
      const chip = el("span", "chip " + (good ? "chip-up" : "chip-down"));
      chip.textContent = `${STAT_META[k].label} ${g[k] > 0 ? "+" : ""}${g[k]}`;
      recap.appendChild(chip);
    });
    if (!any) recap.appendChild(el("span", "chip", "No net change — a quiet date."));
    p.appendChild(recap);

    const score = (b.trust + b.stability + b.complexity + (100 - b.memory)) / 4;
    p.appendChild(el("p", "verdict", verdict(c, b, score)));

    // commitment ending
    if (!b.committed && b.trust >= 70 && b.stability >= 65 && b.complexity >= 55 && b.memory <= 35) {
      b.committed = true;
      const card = el("div", "ending");
      card.appendChild(el("h3", null, "💞  Stable Relationship Achieved"));
      card.appendChild(el("p", null, endingLine(c)));
      p.appendChild(card);
    }

    const row = el("div", "end-row");
    const again = el("button", "primary-btn", "Another date with " + c.name);
    again.addEventListener("click", () => maybeDramaThen(() => startDate(c)));
    const home = el("button", "ghost-btn", "Back to roster");
    home.addEventListener("click", () => maybeDramaThen(renderRoster));
    row.appendChild(again);
    row.appendChild(home);
    p.appendChild(row);
  }

  function verdict(c, b, score) {
    if (score >= 75) return `You and ${c.name} are running in near-constant time. This is working.`;
    if (score >= 55) return `Solid amortized performance. A few more good dates and ${c.name} might commit.`;
    if (score >= 38) return `It's... functional. ${c.name} is reserving judgment.`;
    return `Things are degenerating. ${c.name} is starting to look like a worst case.`;
  }

  function endingLine(c) {
    const lines = {
      trie: "Trie finally lets you finish your own sentences — and listens to every word of the completion.",
      heap: "Heap's apartment is still a mess, but they let you see the root. Every day, on top, stable.",
      array: "Array allocated a permanent, contiguous slot for you. No reallocation ever again.",
      dynarray: "Dynamic Array stops fearing the copy, because you're always there to catch the elements.",
      bloom: "Bloom Filter stops needing certainty. 'Probably forever' turns out to be enough.",
      unionfind: "find(you) and find(them) return the same root now. One component, compressed and whole.",
      dll: "Doubly Linked List keeps every prev and next pointer — and finally lives in the current node, with you.",
      bst: "BST rebalances for good. They stop measuring you against the ex, and the tree stands tall.",
    };
    return lines[c.id] || c.name + " commits to the relationship.";
  }

  function maybeDramaThen(cont) {
    // fire a drama event roughly every 3rd date
    if (datesPlayed > 0 && datesPlayed % 3 === 0 && active) {
      const ev = DRAMA_EVENTS[Math.floor(Math.random() * DRAMA_EVENTS.length)];
      const targetId = active.char.id;
      const s = stage();
      clear(s);
      s.appendChild(dateChrome(active.char));
      const p = panel();
      p.appendChild(el("p", "drama-tag", "⚠ DRAMA EVENT"));
      p.appendChild(el("h2", "summary-title", ev.title));
      p.appendChild(el("p", "narration", ev.text));
      applyFx(targetId, ev.fx, false);
      p.appendChild(fxChips(ev.fx));
      const go = el("button", "primary-btn", "Deal with it →");
      go.addEventListener("click", cont);
      p.appendChild(go);
      return;
    }
    cont();
  }

  // ===========================================================================
  // MECHANICS — the signature mini-games
  // ===========================================================================
  const MECHANICS = {};

  function arenaButtons(arena, items, onPick) {
    const wrap = el("div", "btn-grid");
    items.forEach((it) => {
      const b = el("button", "arena-btn", it.label);
      b.addEventListener("click", () => onPick(it, wrap));
      wrap.appendChild(b);
    });
    arena.appendChild(wrap);
    return wrap;
  }

  // #8 Trie — pick a prefix; it autocompletes. Choose the kindest completion.
  MECHANICS.prefix = function (arena, char, done) {
    const note = el("p", "arena-note", "Commit to a prefix. Trie will autocomplete the rest — instantly, irreversibly.");
    arena.appendChild(note);
    const choices = [
      { label: "“I lo—”", completion: "“…ogged off early to see you.” Sweet, but Trie wanted the other branch.", fx: { trust: 4, complexity: 2, memory: 2 } },
      { label: "“I appreci—”", completion: "“…ate that you let me build the tree slowly.” Warm and honest — Trie relaxes.", fx: { trust: 8, stability: 4 } },
      { label: "“I'm not sure ab—”", completion: "“…out anything.” The ambiguity makes Trie short-circuit. Branch collapse.", fx: { trust: -4, complexity: 5, memory: 6 } },
    ];
    arenaButtons(arena, choices, (it, wrap) => {
      wrap.querySelectorAll("button").forEach((b) => (b.disabled = true));
      arena.appendChild(el("p", "arena-result", "Autocompleted → " + it.completion));
      done(it.fx, null);
    });
  };

  // #9 Heap — extract-max repeatedly; clicking the true max each time = clean dig.
  MECHANICS.heap = function (arena, char, done) {
    let worries = [
      { t: "what to make for dinner", p: 12 },
      { t: "an unanswered text from Tuesday", p: 31 },
      { t: "whether you actually like them", p: 88 },
      { t: "a weird noise the fridge makes", p: 9 },
      { t: "the laundry mountain", p: 22 },
    ];
    let misses = 0;
    const status = el("p", "arena-note");
    arena.appendChild(status);
    const grid = el("div", "btn-grid");
    arena.appendChild(grid);

    function render() {
      clear(grid);
      if (worries.length === 0) {
        const fx = misses === 0
          ? { trust: 9, stability: 5 }
          : misses <= 2 ? { trust: 5, stability: 2, complexity: 2 } : { trust: 1, memory: 5, complexity: 3 };
        const msg = misses === 0
          ? "You extracted in perfect priority order and reached the real root: whether they actually like you. They do."
          : "You eventually reached the root, but rooting around out of order stressed Heap a little.";
        arena.appendChild(el("p", "arena-result", msg));
        done(fx, null);
        return;
      }
      const max = worries.reduce((a, b) => (b.p > a.p ? b : a));
      status.textContent = `${worries.length} worr${worries.length === 1 ? "y" : "ies"} on the heap. Extract the one on top (highest priority).`;
      worries.forEach((w) => {
        const b = el("button", "arena-btn", `${w.t}  ·  p${w.p}`);
        b.addEventListener("click", () => {
          if (w !== max) { misses++; b.classList.add("wrong"); status.textContent = "That wasn't the max — heap property says the top is highest. Try the top."; return; }
          worries = worries.filter((x) => x !== w);
          render();
        });
        grid.appendChild(b);
      });
    }
    render();
  };

  // #10 Array — choose a fixed capacity. Sweet spot wins.
  MECHANICS.allocate = function (arena, char, done) {
    arena.appendChild(el("p", "arena-note", "How many slots of your life do you allocate, up front?"));
    const slider = el("input", "slider");
    slider.type = "range"; slider.min = "1"; slider.max = "20"; slider.value = "8";
    const readout = el("p", "arena-result", "Allocating 8 slots…");
    slider.addEventListener("input", () => (readout.textContent = `Allocating ${slider.value} slots…`));
    arena.appendChild(slider);
    arena.appendChild(readout);
    const commit = el("button", "primary-btn", "Allocate & commit");
    commit.addEventListener("click", () => {
      const v = +slider.value;
      slider.disabled = true; commit.disabled = true;
      let fx, msg;
      if (v >= 7 && v <= 11) { fx = { stability: 9, trust: 5 }; msg = "Just right. Contiguous, no waste, room to live. Array is at peace."; }
      else if (v < 7) { fx = { stability: -4, complexity: 4, memory: 6 }; msg = "Under-allocated. You'll hit capacity soon and pay the reallocation cost."; }
      else { fx = { stability: 2, memory: 7, trust: -2 }; msg = "Over-allocated. Array feels like padding in your address space — wasteful, a little hurt."; }
      arena.appendChild(el("p", "arena-result", msg));
      done(fx, null);
    });
    arena.appendChild(commit);
  };

  // #11 Dynamic Array — add elements; catch the resize when capacity overflows.
  MECHANICS.resize = function (arena, char, done) {
    let size = 0, cap = 4, resizesCaught = 0, missed = 0, finished = false;
    const note = el("p", "arena-note");
    const bar = el("div", "cap-bar");
    const fill = el("div", "cap-fill");
    bar.appendChild(fill);
    arena.appendChild(note); arena.appendChild(bar);
    const row = el("div", "btn-grid");
    arena.appendChild(row);
    const addBtn = el("button", "arena-btn", "Add a feeling (push)");
    const catchBtn = el("button", "arena-btn pulse", "⚡ Catch the copy (resize)");
    catchBtn.style.display = "none";
    const doneBtn = el("button", "primary-btn", "Enough — settle here");
    row.appendChild(addBtn); row.appendChild(catchBtn);
    arena.appendChild(doneBtn);

    function paint() {
      fill.style.width = Math.min(100, (size / cap) * 100) + "%";
      const atCap = size >= cap;
      note.textContent = atCap
        ? `OVERFLOW IMMINENT — size ${size} / cap ${cap}. Catch the copy before they spill!`
        : `size ${size} / cap ${cap}. They're opening up. Keep going.`;
      fill.classList.toggle("danger", atCap);
      catchBtn.style.display = atCap ? "" : "none";
      addBtn.disabled = atCap;
    }
    addBtn.addEventListener("click", () => { if (finished) return; size++; paint(); });
    catchBtn.addEventListener("click", () => {
      if (finished) return;
      resizesCaught++; cap *= 2; paint();
    });
    doneBtn.addEventListener("click", () => {
      if (finished) return; finished = true;
      addBtn.disabled = catchBtn.disabled = doneBtn.disabled = true;
      let fx, msg;
      if (size >= 5 && resizesCaught >= 1) { fx = { trust: 10, stability: 6, complexity: 3 }; msg = "You let them grow AND caught every expensive copy. Amortized, you were always there."; }
      else if (size >= 5) { fx = { trust: 5, complexity: 4, memory: 4 }; msg = "They opened up a lot — you mostly kept up with the resizing."; }
      else { fx = { trust: 2, stability: 3 }; msg = "A gentle, low-capacity date. Safe, if a little shallow."; }
      arena.appendChild(el("p", "arena-result", msg));
      done(fx, null);
    });
    paint();
  };

  // #12 Bloom Filter — query to drive false-positive rate down.
  MECHANICS.bloom = function (arena, char, done) {
    let fp = 60; // false-positive %
    let asked = 0;
    const note = el("p", "arena-note");
    arena.appendChild(note);
    const queries = [
      { q: "“Do you remember our first conversation?”", a: "“Probably! …or I'm thinking of a podcast. Hard to say.”", drop: 8 },
      { q: "“Have you ever felt this about anyone else?”", a: "“Definitely not — that one I can rule out cleanly.”", drop: 18 },
      { q: "“Is this real, or am I just in your bit array?”", a: "“…you're hashing to a lot of my bits. That's not nothing.”", drop: 14 },
      { q: "“Would you notice if I were gone?”", a: "“Yes. The absence wouldn't false-positive. That's the test.”", drop: 16 },
    ];
    const grid = el("div", "btn-grid");
    arena.appendChild(grid);
    const finish = el("button", "primary-btn", "Decide how you feel");

    function paint() {
      note.textContent = `Estimated false-positive rate: ${fp}%  ·  ${asked} quer${asked === 1 ? "y" : "ies"} asked.`;
    }
    queries.forEach((qd) => {
      const b = el("button", "arena-btn", qd.q);
      b.addEventListener("click", () => {
        if (b.disabled) return;
        b.disabled = true; asked++;
        fp = Math.max(3, fp - qd.drop);
        arena.appendChild(el("p", "arena-result", qd.a));
        paint();
        if (asked >= 2 && !arena.contains(finish)) arena.appendChild(finish);
      });
      grid.appendChild(b);
    });
    finish.addEventListener("click", () => {
      grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
      finish.disabled = true;
      const fx = fp <= 15 ? { trust: 9, complexity: 5 } : fp <= 30 ? { trust: 5, complexity: 3 } : { trust: 2, memory: 4, complexity: 3 };
      const msg = fp <= 15
        ? `Down to ${fp}% false positives. Not certainty — but close enough to trust. Bloom is moved.`
        : `Still ${fp}% uncertain. Workable, but Bloom can tell you didn't dig for the clean 'no's.`;
      arena.appendChild(el("p", "arena-result", msg));
      done(fx, null);
    });
    paint();
  };

  // #13 Union-Find — connect the two circles; long chains penalized (compress!).
  MECHANICS.union = function (arena, char, done) {
    arena.appendChild(el("p", "arena-note", "Click a name from YOUR circle, then one from THEIRS, to union the sets. Connect every node into one component."));
    const yours = ["you", "your sister", "your roommate"];
    const theirs = ["them", "their best friend", "their cousin"];
    const linked = new Set();
    let pending = null;
    let unions = 0;
    const board = el("div", "union-board");
    const colA = el("div", "union-col");
    colA.appendChild(el("div", "union-h", "your set"));
    const colB = el("div", "union-col");
    colB.appendChild(el("div", "union-h", "their set"));
    board.appendChild(colA); board.appendChild(colB);
    arena.appendChild(board);
    const status = el("p", "arena-result", "0 unions — two separate trees.");
    arena.appendChild(status);
    const finish = el("button", "primary-btn", "Run find() — are we one set?");

    function mkNode(name, side, col) {
      const b = el("button", "arena-btn node", name);
      b.addEventListener("click", () => {
        if (!pending) { pending = { name, side, b }; b.classList.add("sel"); return; }
        if (pending.side === side) { pending.b.classList.remove("sel"); pending = { name, side, b }; b.classList.add("sel"); return; }
        // valid cross-set union
        pending.b.classList.add("done"); b.classList.add("done");
        pending.b.classList.remove("sel");
        linked.add(pending.name); linked.add(name);
        pending = null; unions++;
        status.textContent = `${unions} union${unions > 1 ? "s" : ""} — ${linked.size}/6 people connected.`;
        if (linked.size >= 6 && !arena.contains(finish)) arena.appendChild(finish);
      });
      col.appendChild(b);
    }
    yours.forEach((n) => mkNode(n, "A", colA));
    theirs.forEach((n) => mkNode(n, "B", colB));

    finish.addEventListener("click", () => {
      finish.disabled = true;
      const fx = { trust: 9, stability: 6, complexity: 3 };
      arena.appendChild(el("p", "arena-result", "find(you) == find(them). One connected component, paths compressed. Union-Find is finally sure."));
      done(fx, null);
    });
  };

  // #14 Doubly Linked List — walk them to 'now' without overshooting.
  MECHANICS.traverse = function (arena, char, done) {
    const nodes = ["2 exes ago", "last year", "last week", "NOW", "next week", "the imagined future"];
    let pos = 0; // start lost in the past
    let moves = 0;
    const track = el("div", "track");
    arena.appendChild(track);
    const note = el("p", "arena-note");
    arena.appendChild(note);
    const row = el("div", "btn-grid");
    const prev = el("button", "arena-btn", "‹ prev (back)");
    const next = el("button", "arena-btn", "next (forward) ›");
    const stay = el("button", "primary-btn", "“Stay here. With me.”");
    row.appendChild(prev); row.appendChild(next);
    arena.appendChild(row); arena.appendChild(stay);

    function paint() {
      clear(track);
      nodes.forEach((nm, idx) => {
        const cell = el("div", "track-cell" + (idx === pos ? " here" : "") + (nm === "NOW" ? " now" : ""), nm);
        track.appendChild(cell);
      });
      note.textContent = nodes[pos] === "NOW"
        ? "They're on the current node. Lock it in before they drift."
        : `They're stuck on “${nodes[pos]}.” Walk them toward NOW.`;
    }
    prev.addEventListener("click", () => { pos = Math.max(0, pos - 1); moves++; paint(); });
    next.addEventListener("click", () => { pos = Math.min(nodes.length - 1, pos + 1); moves++; paint(); });
    stay.addEventListener("click", () => {
      prev.disabled = next.disabled = stay.disabled = true;
      let fx, msg;
      if (nodes[pos] === "NOW") { fx = { trust: 10, stability: 6 }; msg = "You landed them exactly on NOW and asked them to stay. They keep their pointers — but they live here, with you."; }
      else { fx = { trust: -2, memory: 5, complexity: 3 }; msg = `You committed on “${nodes[pos]}” instead of NOW. Pointer-chasing wins again — for now.`; }
      arena.appendChild(el("p", "arena-result", msg));
      done(fx, null);
    });
    paint();
  };

  // #15 BST — insert topics; keep the tree balanced (alternate sides).
  MECHANICS.insert = function (arena, char, done) {
    const topics = [
      { t: "your messy childhood", side: "left" },
      { t: "a recent small win", side: "right" },
      { t: "an old regret", side: "left" },
      { t: "a hope for next year", side: "right" },
      { t: "a fear you don't share", side: "left" },
      { t: "something that made you laugh", side: "right" },
    ];
    let left = 0, right = 0, inserted = 0;
    const note = el("p", "arena-note");
    arena.appendChild(note);
    const balBar = el("div", "bal-bar");
    const balDot = el("div", "bal-dot");
    balBar.appendChild(balDot);
    arena.appendChild(balBar);
    const grid = el("div", "btn-grid");
    arena.appendChild(grid);
    const finish = el("button", "primary-btn", "Let the tree settle");

    function paint() {
      const skew = right - left; // -inserted..inserted
      const pct = 50 + (skew / Math.max(1, inserted)) * 40;
      balDot.style.left = Math.max(4, Math.min(96, pct)) + "%";
      const diff = Math.abs(left - right);
      balDot.classList.toggle("danger", diff >= 2);
      note.textContent = `left ${left} · right ${right}  —  ${diff >= 2 ? "leaning hard, like their ex left them." : "nicely balanced."}`;
    }
    topics.forEach((tp) => {
      const b = el("button", "arena-btn", `${tp.t}  (compares ${tp.side})`);
      b.addEventListener("click", () => {
        if (b.disabled) return;
        b.disabled = true; inserted++;
        if (tp.side === "left") left++; else right++;
        paint();
        if (inserted >= 4 && !arena.contains(finish)) arena.appendChild(finish);
      });
      grid.appendChild(b);
    });
    finish.addEventListener("click", () => {
      grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
      finish.disabled = true;
      const diff = Math.abs(left - right);
      const fx = diff <= 1 ? { trust: 9, complexity: 6, stability: 4 } : diff === 2 ? { trust: 4, complexity: 3 } : { trust: -2, stability: -4, complexity: 2 };
      const msg = diff <= 1
        ? "Balanced. O(log n) to anywhere in their heart. BST stands tall and stops thinking about the ex."
        : "You loaded one side. BST tips toward the brittle, leaning shape their ex left them in.";
      arena.appendChild(el("p", "arena-result", msg));
      done(fx, null);
    });
    paint();
  };

  MECHANICS._fallback = function (arena, char, done) {
    const b = el("button", "primary-btn", "Share a quiet moment");
    b.addEventListener("click", () => done({ trust: 4, stability: 3 }, "A simple, sincere moment passes between you."));
    arena.appendChild(b);
  };

  // ---- boot ----------------------------------------------------------------
  window.addEventListener("DOMContentLoaded", renderRoster);
})();
