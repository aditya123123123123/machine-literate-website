(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) return;
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) processPreload(link);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") continue;
      for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
    }
  }).observe(document, {
    childList: true,
    subtree: true
  });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep) return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
function celebrate(host, quiet, small = false) {
  const scene = host.querySelector(small ? ".celebration" : ".keeper-card") || host;
  if (quiet) {
    scene.classList.add("quiet-celebration");
    return () => scene.classList.remove("quiet-celebration");
  }
  const layer = document.createElement("div");
  layer.className = "paper-confetti";
  layer.setAttribute("aria-hidden", "true");
  scene.append(layer);
  const colors = ["#ed9255", "#e882a4", "#78a776", "#8763b4", "#e8ba4f"], animations = [];
  const { width, height } = scene.getBoundingClientRect(), clamp = (x) => Math.min(width - 20, Math.max(20, x));
  for (let i = 0; i < (small ? 40 : 100); i++) {
    const piece = document.createElement("i");
    layer.append(piece);
    piece.style.backgroundColor = colors[i % colors.length];
    const shape = i % 5;
    piece.style.width = `${shape === 0 ? 4 : 6 + Math.random() * 6}px`;
    piece.style.height = `${shape === 0 ? 18 : shape === 1 ? 8 : 8 + Math.random() * 9}px`;
    piece.style.borderRadius = shape === 1 ? "50%" : "1px";
    const origin = width * (i % 2 ? 0.78 : 0.22), x = clamp(origin + (Math.random() - 0.5) * 26), y = height * 0.42 + (Math.random() - 0.5) * 22, vx = (Math.random() - 0.5) * width * 0.7, vy = -height * (0.25 + Math.random() * 0.4), gravity = height * 1.7, spin = Math.random() * 360, duration = 1500 + Math.random() * 850;
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    const frames = Array.from({ length: 13 }, (_, n) => {
      const t = n / 12, px = clamp(x + vx * t + Math.sin(t * 7 + i) * 12) - x, py = vy * t + 0.5 * gravity * t * t;
      return { offset: t, transform: `translate(${px}px,${py}px) rotate(${spin + t * 640}deg) scaleY(${0.2 + 0.8 * Math.abs(Math.cos(t * Math.PI * 4))})`, opacity: t < 0.08 ? t / 0.08 : t > 0.75 ? (1 - t) / 0.25 : 1 };
    });
    animations.push(piece.animate(frames, { duration, delay: Math.random() * 100, easing: "linear", fill: "both" }));
  }
  const badge = scene.querySelector(".badge,.reward-badge");
  if (badge) animations.push(badge.animate([{ transform: "scale(.5)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.7 }, { transform: "scale(1)", opacity: 1 }], { duration: 500, easing: "ease-out" }));
  const cleanup = () => {
    animations.forEach((a) => a.cancel());
    layer.remove();
  };
  void Promise.all(animations.map((a) => a.finished.catch(() => {
  }))).then(cleanup);
  return cleanup;
}
const CLUE_ORDER = Object.freeze(["color", "ears", "spots", "size"]);
const NOT_SURE = "Not sure yet";
const LABELS = ["Sparkit", "Mallow"];
function validate(t) {
  if (!t || !["warm", "cool", "neutral"].includes(t.color) || !["pointy", "round"].includes(t.ears) || !Number.isInteger(t.spots) || t.spots < 0 || t.spots > 4 || !["S", "M", "L"].includes(t.size)) throw new TypeError("Invalid traits");
}
function fitSorter(examples2) {
  if (!Array.isArray(examples2)) throw new TypeError("Expected examples array");
  for (const e of examples2) {
    if (!e || !LABELS.includes(e.label)) throw new TypeError("Invalid example label");
    validate(e.traits);
  }
  const groups = LABELS.map((label) => examples2.filter((e) => e.label === label));
  if (groups.some((group) => group.length === 0)) return { clue: null, values: null };
  for (const clue of CLUE_ORDER) {
    const [g, m] = groups.map((group) => new Set(group.map((e) => e.traits[clue])));
    if (g.size === 1 && m.size === 1) {
      const gv = [...g][0], mv = [...m][0];
      if (gv !== mv) return { clue, values: { Sparkit: gv, Mallow: mv } };
    }
  }
  return { clue: null, values: null };
}
function predict(model, traits2) {
  validate(traits2);
  if (model.clue === null) return { label: NOT_SURE, clue: null };
  const label = LABELS.find((label2) => model.values[label2] === traits2[model.clue]) ?? NOT_SURE;
  return { label, clue: model.clue };
}
function sortCreature$1(examples2, traits2) {
  return predict(fitSorter(examples2), traits2);
}
const G1 = { "color": "warm", "ears": "pointy", "spots": 1, "size": "M" };
const M1 = { "color": "cool", "ears": "round", "spots": 0, "size": "M" };
const N1 = { "color": "warm", "ears": "pointy", "spots": 3, "size": "M" };
const T = { "color": "cool", "ears": "pointy", "spots": 2, "size": "M" };
const R1 = { "color": "warm", "ears": "pointy", "spots": 3, "size": "M" };
const R3 = { "color": "cool", "ears": "round", "spots": 4, "size": "M" };
const U1 = { "color": "warm", "ears": "round", "spots": 4, "size": "M" };
const data = {
  G1,
  M1,
  N1,
  T,
  R1,
  R3,
  U1
};
const palettes = { a: { warm: "#E29A4E", cool: "#3F6E97", neutral: "#8A8C84" } };
const ink = "#273239", cream = "#F6EDDB";
function valid(t, p) {
  if (!t || !["warm", "cool", "neutral"].includes(t.color) || !["pointy", "round"].includes(t.ears) || !Number.isInteger(t.spots) || t.spots < 0 || t.spots > 4 || !["S", "M", "L"].includes(t.size) || !Number.isFinite(p) || p <= 0) throw Error("Invalid traits");
}
function root(t, p, content2, grid = 200) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${p}" height="${p}" viewBox="0 0 ${grid} ${grid}" role="img" aria-label="${t.color}, ${t.ears} ears, ${t.spots} spots, size ${t.size}">${content2}</svg>`;
}
function wrap(t, p, content2) {
  valid(t, p);
  const s = { S: 0.72, M: 0.88, L: 1 }[t.size];
  return root(t, p, `<g transform="translate(100 184) scale(${s}) translate(-100 -184)">${content2}</g>`);
}
const SPOTS = { a: [[124, 134, 10], [100, 148, 10], [146, 152, 10], [74, 140, 10]] };
function spots(t, k) {
  return `<g fill="${cream}" stroke="none">${SPOTS[k].slice(0, t.spots).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
}
function sticker(t, sizePx) {
  valid(t, sizePx);
  const c = palettes.a[t.color];
  const ears = t.ears === "pointy" ? '<path d="M50 80L35 24Q34 20 39 22L83 61Z M117 61L161 22Q166 20 165 24L150 80Z"/>' : '<path d="M49 81C21 77 21 38 45 34C68 30 84 53 81 70Z M119 70C116 53 132 30 155 34C179 38 179 77 151 81Z"/>';
  return wrap(t, sizePx, `<g fill="${c}" stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M44 143Q18 153 15 126Q5 148 23 161L49 164Z"/>${ears}<path d="M57 161L51 183H75L85 165 M115 165L125 183H149L143 161"/><path d="M72 57L128 57L158 84L170 132Q174 158 148 170L52 170Q26 158 30 132L42 84Z"/></g><g fill="${ink}"><ellipse cx="74" cy="95" rx="7.5" ry="10"/><ellipse cx="126" cy="95" rx="7.5" ry="10"/><path d="M94 110H106L100 116Z"/></g><g fill="${cream}"><circle cx="76.5" cy="91" r="2.6"/><circle cx="128.5" cy="91" r="2.6"/></g>${spots(t, "a")}`);
}
const creatures = data;
const examples = (ids) => ids.map((id) => ({ traits: { ...creatures[id] }, label: id === "M1" || id === "R3" || id === "U1" ? "Mallow" : "Sparkit" }));
const sortCreature = (e, t) => sortCreature$1(e, t);
const traits = (id) => `${creatures[id].color === "warm" ? "orange" : "blue"}, ${creatures[id].ears} ears, ${creatures[id].spots} ${creatures[id].spots === 1 ? "spot" : "spots"}`;
const image = (id) => `/creatures/${creatures[id].color}-${creatures[id].ears}-${creatures[id].spots}.webp`;
const fallbackImage = (id) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sticker(creatures[id], 256))}`;
const story = [
  "I'm Keeper Fern. Welcome to the Creature Sanctuary — a safe home for creatures.",
  "Sparkits: pointy ears. Mallows: round ears. Two homes.",
  "My new Sorter needs examples. Can you teach it?"
];
const steps = [
  { title: "Teach the Sorter", short: "Meet the sorter", text: "Use the ears to choose each home.", scene: "An empty sorter stands between Sparkit home and Mallow home." },
  { title: "Two creatures. Two homes.", short: "Teach it", text: "Drag — or tap a creature, then its home.", scene: "Two creatures waiting above two homes. Drag each creature to the home matching its ears, or tap a creature then tap a home." },
  { title: "Give it a go.", short: "Try it", text: "Predict its home. Then run the Sorter.", scene: "An orange creature with pointy ears and three spots waits above the sorter." },
  { title: "Where will it go?", short: "Uh-oh", text: "Predict its home. Then run the Sorter.", scene: "A blue creature with pointy ears and two spots waits above the sorter." },
  { title: "Which clue did it use?", short: "Why?", text: "Why send THIS one to Mallow? Pick the clue the Sorter used.", scene: "Compare the tricky creature with the two training examples." },
  { title: "Teach one new example", short: "New example", text: "The Sorter thinks blue means Mallow. Which of these 3 would fix its mistake?", scene: "Three new examples wait above the Sorter scene. Drag a creature to the home matching its ears." },
  { title: "Test the new rule.", short: "Real test", text: "Guess its home, then run the Sorter. Three checks.", scene: "Three checks: orange round ears, blue round ears, then the taught blue pointy creature." },
  { title: "The Sorter got better!", short: "Well done", text: "The Sorter got better!", scene: "The sorter and creatures celebrate with confetti." },
  { title: "Rescue Grandma's email", short: "A real-world challenge", text: "Grandma's email went to Spam. Help the filter learn.", scene: "Grandma’s birthday email is in Spam. Choose a counterexample." },
  { title: "Sorters are all around you", short: "Real apps", text: "Real apps learn from examples too. Explore the cards if you like.", scene: "Four cards show how real apps learn." },
  { title: "Same mistake, real life", short: "A photo mistake", text: "Look at the training photos. The app says this beach dog isn’t a dog.", scene: "Three dogs on grass in training photos and a dog on sand marked wrong." },
  { title: "You did it!", short: "Trainer card", text: "You're an AI Trainer! You taught a machine with examples.", scene: "Your printable AI Trainer card and three takeaways." }
];
const keeperResults = {
  taught: "The Sorter learned from 2 creatures.",
  wrongHome: "Uh-oh! This Sparkit went to Mallow home.",
  repaired: "Your new example helped! Test the Sorter again.",
  rescued: "Grandma's email is back in the Inbox! Friendly messages can use capital letters too."
};
const gameMessage = "GOOD LUCK AT THE GAME!!";
const mailChoices = [{ id: "phone", text: "WIN A FREE PHONE", sender: "Unknown sender" }, { id: "game", text: gameMessage, sender: "A friend" }, { id: "lunch", text: "see you at lunch", sender: "A friend" }];
const mailExamples = [{ text: "WIN A PRIZE! https://prize.invalid", label: "Spam" }, { text: "FREE GIFT! https://gift.invalid", label: "Spam" }, { text: "See you after school", label: "Inbox" }, { text: "Thanks for your help", label: "Inbox" }];
const grandma = "HAPPY BIRTHDAY!!";
const features = { allCaps: (s) => {
  const body = s.replace(/https?:\/\/\S+/gi, "");
  return /[A-Z]/.test(body) && body === body.toUpperCase();
}, hasLink: (s) => /https?:\/\//i.test(s), mentionsPrize: (s) => /prize|gift/i.test(s) };
function classifyMail(examples2, text) {
  for (const [clue, feature] of Object.entries(features)) {
    const spam = new Set(examples2.filter((x) => x.label === "Spam").map((x) => feature(x.text)));
    const inbox = new Set(examples2.filter((x) => x.label === "Inbox").map((x) => feature(x.text)));
    if (spam.size && inbox.size && ![...spam].some((x) => inbox.has(x))) {
      return { clue, label: spam.has(feature(text)) ? "Spam" : "Inbox" };
    }
  }
  return { clue: null, label: "Not sure yet" };
}
const testIds = ["U1", "R3", "T"];
const initial = () => ({ views: {}, predictions: {}, tests: [], testIndex: 0, bonusOpen: false, bonusReview: false, bonusTests: [], repairMisses: 0, flipped: [], realClue: false, grandmaSeen: false, storySeen: false, storyIndex: 0, step: 1, training: [], solved: [1, 8], attempts: [], feedback: "", result: null, mailFixed: false });
const testId = (s) => s.step === 3 ? "N1" : s.step === 4 ? "T" : testIds[s.testIndex];
const rightHome = (id) => creatures[id].ears === "pointy" ? "Sparkit" : "Mallow";
const predictionRight = (t) => t.guess === t.result.label;
const predictionMessage = (t) => `${predictionRight(t) ? "✓ Your guess: right!" : "× Your guess: not this time."} You guessed ${t.guess}. The Sorter chose ${t.result.label} — ${t.result.label === rightHome(t.id) ? "right home." : "wrong home (look at its ears)."}`;
function transition(old, action2) {
  const s = structuredClone(old);
  const done = () => {
    if (!s.solved.includes(s.step)) s.solved.push(s.step);
  };
  const visit = () => {
    s.selected = void 0;
    const saved = s.views[s.step];
    if (saved) {
      s.feedback = saved.feedback;
      s.result = saved.result;
      return;
    }
    s.feedback = "";
    s.result = null;
    if ([3, 4, 7].includes(s.step)) {
      if (s.step === 7) {
        const t = s.tests[s.testIndex];
        if (t) {
          s.result = t.result;
          s.feedback = predictionMessage(t);
        }
      } else if (s.solved.includes(s.step)) {
        s.result = sortCreature(examples(s.training.filter((x) => x !== "T")), creatures[testId(s)]);
        s.feedback = predictionMessage({ id: testId(s), guess: s.predictions[s.step], result: s.result });
      }
    }
  };
  if (action2.type === "story-next" || action2.type === "story-skip") {
    if (s.step === 1 && !s.storySeen) {
      if (action2.type === "story-skip" || s.storyIndex === 2) s.storySeen = true;
      else s.storyIndex++;
    }
    return s;
  }
  if (action2.type === "grandma-start") {
    if (s.step === 9) s.grandmaSeen = true;
    return s;
  }
  if (s.step === 10 && s.appOpen) {
    if (action2.type === "back" || action2.type === "app-close") s.appOpen = void 0;
    return s;
  }
  if (action2.type === "back" && s.step === 12 && s.bonusOpen) {
    s.bonusOpen = false;
    return s;
  }
  if (action2.type === "back") {
    s.views[s.step] = { feedback: s.feedback, result: s.result };
    s.step = Math.max(1, s.step - 1);
    visit();
    return s;
  }
  if (action2.type === "next") {
    if (s.solved.includes(s.step) && s.step < 12) {
      s.views[s.step] = { feedback: s.feedback, result: s.result };
      s.storySeen = true;
      s.step++;
      visit();
    }
    return s;
  }
  if (s.step === 12) {
    if (action2.type === "bonus") s.bonusOpen = !s.bonusOpen;
    if (action2.type === "bonus-close") s.bonusOpen = false;
    if (action2.type === "bonus-next" && s.bonusOpen) s.bonusReview = false;
    if (action2.type === "bonus-predict" && s.bonusOpen && !s.bonusReview && s.bonusTests.length < 3 && ["Sparkit", "Mallow"].includes(action2.home)) {
      const id = testIds[s.bonusTests.length];
      s.bonusReview = true;
      s.attempts.push(action2);
      s.bonusTests.push({ id, guess: action2.home, result: sortCreature(examples(s.training.filter((x) => x !== "T")), creatures[id]) });
    }
    return s;
  }
  if (s.step === 10 && (action2.type === "flip" || action2.type === "app-open")) {
    if (["photos", "email", "music", "voice"].includes(action2.card)) {
      if (!s.flipped.includes(action2.card)) s.flipped.push(action2.card);
      if (action2.type === "app-open") s.appOpen = action2.card;
    }
    return s;
  }
  if (s.solved.includes(s.step)) return s;
  if (action2.type === "select" && (s.step === 2 && ["G1", "M1"].includes(action2.id) && !s.training.includes(action2.id) || s.step === 6 && ["R1", "T", "R3"].includes(action2.id))) {
    s.selected = action2.id;
    s.feedback = "";
    return s;
  }
  if (action2.type === "place" && s.step === 6) {
    s.selected = void 0;
    if (action2.home !== rightHome(action2.id)) {
      s.feedback = "× Look at the ears and try again.";
      return s;
    }
    return transition(s, { type: "repair", id: action2.id });
  }
  if (action2.type === "predict" && [3, 4, 7].includes(s.step) && !s.result && ["Sparkit", "Mallow"].includes(action2.home)) {
    s.predictions[s.step] = action2.home;
    s.attempts.push(action2);
    return s;
  }
  if (action2.type === "test-next" && s.step === 7 && s.result && s.testIndex < 2) {
    s.testIndex++;
    s.result = null;
    s.feedback = "";
    delete s.predictions[7];
    return s;
  }
  if (action2.type === "pick") {
    if (s.step === 6 && action2.target === "repair" && ["R1", "T", "R3"].includes(action2.value)) {
      s.repairPick = action2.value;
      s.feedback = "";
    }
    if (s.step === 9 && action2.target === "mail" && ["phone", "game", "lunch"].includes(action2.value)) {
      s.grandmaSeen = true;
      s.mailPick = action2.value;
      s.feedback = "";
    }
    return s;
  }
  if (s.step === 10 && action2.type === "app-answer" && ["plays", "broken", "knows"].includes(action2.value)) {
    s.attempts.push(action2);
    s.appPick = action2.value;
    if (action2.value === "plays") {
      s.feedback = "✓ Right! Starting a song isn't the same as liking it. Skips are clues too.";
      done();
    } else s.feedback = action2.value === "broken" ? "× The app still plays songs. Maya skips them. What clue is it missing?" : "× It cannot know all her favourites. It needs clues from what Maya does.";
    return s;
  }
  if (s.step === 11 && (action2.type === "real-clue" || action2.type === "real-fix")) {
    if (action2.type === "real-clue" && !s.realClue && ["grass", "fur", "legs"].includes(action2.value)) {
      s.attempts.push(action2);
      s.realPick = action2.value;
      if (action2.value === "grass") {
        s.realClue = true;
        s.realPick = void 0;
        s.feedback = "";
      } else s.feedback = action2.value === "fur" ? "× The beach dog has fur too. What's different?" : "× The beach dog has four legs too. What's different?";
    } else if (action2.type === "real-fix" && s.realClue && ["places", "grass"].includes(action2.value)) {
      s.attempts.push(action2);
      s.realPick = action2.value;
      if (action2.value === "places") {
        s.feedback = "✓ Better examples can help. Keep testing dogs in new places.";
        done();
      } else s.feedback = "× More grass teaches the same clue. Try dogs in different places.";
    }
    return s;
  }
  if (s.step === 2 && action2.type === "place" && ["G1", "M1"].includes(action2.id)) {
    s.selected = void 0;
    s.attempts.push(action2);
    const home = rightHome(action2.id);
    if (action2.home !== home) {
      s.feedback = "× Look at the ears and try again.";
      return s;
    }
    if (!s.training.includes(action2.id)) s.training.push(action2.id);
    if (s.training.includes("G1") && s.training.includes("M1")) {
      done();
      s.feedback = "✓ Both examples saved. Now test the Sorter.";
    } else s.feedback = `✓ ${home} example saved. Teach one more.`;
  }
  if ([3, 4, 7].includes(s.step) && action2.type === "run" && s.predictions[s.step] && !s.result) {
    s.attempts.push(action2);
    const id = testId(s);
    s.result = sortCreature(examples(s.step < 6 ? s.training.filter((x) => x !== "T") : s.training), creatures[id]);
    const t = { id, guess: s.predictions[s.step], result: s.result };
    s.feedback = predictionMessage(t);
    if (s.step === 7) {
      s.tests.push(t);
      if (s.tests.length === 3) {
        const allRight = s.tests.every((t2) => t2.result.label === rightHome(t2.id));
        s.feedback += allRight ? " All three right this time. Real AI still needs testing on new cases." : " Some choices were wrong. Real AI needs testing on new cases.";
        done();
      }
    } else done();
  }
  if (s.step === 5 && action2.type === "clue") {
    s.attempts.push(action2);
    if (action2.clue === sortCreature(examples(s.training.filter((x) => x !== "T")), creatures.T).clue) {
      s.feedback = "✓ The Sorter used color. Blue fooled it.";
      done();
    } else s.feedback = "× Compare the blue creatures. Which clue matches? Try again.";
  }
  if (s.step === 6 && action2.type === "repair" && ["R1", "R3", "T"].includes(action2.id)) {
    s.selected = void 0;
    s.attempts.push(action2);
    const trial = sortCreature(examples([...s.training, action2.id]), creatures.T);
    if (trial.clue === "ears" && trial.label === "Sparkit") {
      if (!s.training.includes(action2.id)) s.training.push(action2.id);
      s.result = trial;
      s.feedback = "✓ Before: color. Now: ears. Better examples can help. Keep testing.";
      done();
    } else {
      s.repairMisses++;
      s.feedback = s.repairMisses === 1 ? "× Right home! But color still explains all the examples, so the Sorter keeps its color rule." : s.repairMisses === 2 ? "× Right home. Look for a creature where color and ears disagree." : "× Right home. Try the blue Sparkit with pointy ears.";
    }
  }
  if (s.step === 9 && action2.type === "mail" && s.mailPick) {
    s.attempts.push(action2);
    if (s.mailPick === "phone") {
      s.feedback = "× Try another one. An unknown sender's free-phone offer really is junk mail.";
      return s;
    }
    if (s.mailPick === "lunch") {
      s.feedback = "× Try another one. Find a friendly message in capital letters.";
      return s;
    }
    const prediction = classifyMail([...mailExamples, { text: gameMessage, label: "Inbox" }], grandma);
    if (prediction.label === "Inbox") {
      s.mailFixed = true;
      s.feedback = "✓ A friendly message in capital letters changed the clue. Keep checking for mistakes.";
      done();
    }
  }
  return s;
}
const KEY = "ml-sanctuary-quest-v1";
function restore(raw) {
  try {
    const saved = JSON.parse((raw || "null").replace(/Glimmer/g, "Sparkit").replace(/Mossback|Mossmallow/g, "Mallow"));
    if (![1, 2, 3].includes(saved?.version) || !Array.isArray(saved.actions) || saved.actions.length > 2e3) throw Error();
    let state = initial();
    const history = [];
    for (const a of saved.actions) {
      if (!a || !["next", "back", "run", "mail", "place", "clue", "repair", "pick", "story-next", "story-skip", "flip", "real-clue", "real-fix", "predict", "test-next", "app-answer", "bonus", "bonus-close", "bonus-next", "bonus-predict", "select", "grandma-start", "app-open", "app-close"].includes(a.type)) throw Error();
      if (["predict", "bonus-predict"].includes(a.type) && !["Sparkit", "Mallow"].includes(a.home)) throw Error();
      if (a.type === "app-answer" && !["plays", "broken", "knows"].includes(a.value)) throw Error();
      if (a.type === "pick" && !(a.target === "repair" && ["R1", "T", "R3"].includes(a.value) || a.target === "mail" && ["phone", "game", "lunch"].includes(a.value))) throw Error();
      if (a.type === "select" && !["G1", "M1", "R1", "T", "R3"].includes(a.id)) throw Error();
      if (a.type === "place" && (!["G1", "M1", "R1", "T", "R3"].includes(a.id) || !["Sparkit", "Mallow"].includes(a.home))) throw Error();
      if (a.type === "repair" && !["R1", "R3", "T"].includes(a.id)) throw Error();
      if (a.type === "clue" && !["color", "ears", "spots"].includes(a.clue)) throw Error();
      if (["flip", "app-open"].includes(a.type) && !["photos", "email", "music", "voice"].includes(a.card)) throw Error();
      if (a.type === "real-clue" && !["grass", "fur", "legs"].includes(a.value)) throw Error();
      if (a.type === "real-fix" && !["places", "grass"].includes(a.value)) throw Error();
      if (saved.version < 3 && a.type === "run" && !state.predictions[state.step]) break;
      state = transition(state, a);
      history.push(a);
    }
    return { state, history };
  } catch {
    return { state: initial(), history: [] };
  }
}
const sprite = (id, cls = "") => `<img class="creature-sprite ${cls}" src="${image(id)}" alt="${traits(id)}" width="150" height="150">`;
const earRule = (home) => `<span class="ear-rule">${home === "Sparkit" ? "pointy ears" : "round ears"}</span>`;
const house = (home, id, status = "", interactive = false, disabled = false) => `<${interactive ? "button" : "div"} class="home-card zone-${home === "Sparkit" ? "glimmer" : "mossback"} ${status === "Wrong" ? "wrong" : status ? "correct" : interactive ? "empty-target" : ""}" ${interactive ? `data-home="${home}" aria-label="${home} home ${home === "Sparkit" ? "pointy" : "round"} ears${status ? " " + status + " home" : ""}" aria-describedby="teach-instructions" aria-pressed="${!!id}" ${disabled ? "disabled" : ""}` : ""}><span class="home-drawing"><img class="home-art" src="/art/home-${home === "Sparkit" ? "glimmer" : "mossback"}.webp" alt="" width="220" height="220"><span class="home-fallback" aria-hidden="true">${home === "Sparkit" ? "△" : "◠"}</span>${id ? sprite(id) : ""}</span><strong>${home} home</strong> ${earRule(home)} <span class="status-tag ${status ? "" : "status-placeholder"}" ${status ? "" : 'aria-hidden="true"'}>${status ? `${status} home` : "Ready"}</span></${interactive ? "button" : "div"}>`;
const sorter = () => `<div class="sorter-art"><span class="sorter-fallback" aria-hidden="true">▣<br>╱ ╲</span><img src="/art/sorter.webp" alt="Sorter machine with an eye and two chutes" width="210" height="210"><i class="lens-glow" aria-hidden="true"></i><i class="chute-flash left" aria-hidden="true"></i><i class="chute-flash right" aria-hidden="true"></i><i class="machine-spark s1" aria-hidden="true"></i><i class="machine-spark s2" aria-hidden="true"></i><i class="machine-spark s3" aria-hidden="true"></i></div>`;
class Stage {
  constructor(root2) {
    this.root = root2;
    root2.className = "figma-stage";
    root2.dataset.renderer = "figma";
    root2.addEventListener("error", (e) => {
      const img = e.target;
      if (img.tagName === "IMG" && !img.src.includes("/creatures/")) {
        img.hidden = true;
        img.parentElement?.classList.add("art-failed");
      }
    }, true);
  }
  root;
  lowpower = new URLSearchParams(location.search).has("lowpower");
  staticMode = ["static", "fallback"].some((x) => new URLSearchParams(location.search).has(x));
  onHome;
  motion = false;
  animations = [];
  generation = 0;
  cancel() {
    this.generation++;
    this.animations.forEach((a) => a.cancel());
    this.animations = [];
    delete this.root.dataset.sorting;
  }
  anim(el, frames, options2) {
    if (!el) return;
    const a = el.animate(frames, options2);
    this.animations.push(a);
    return a;
  }
  async run(s) {
    this.cancel();
    const token = this.generation;
    this.root.dataset.sorting = "running";
    if (!this.quiet) {
      const creature2 = this.root.querySelector(".queue .creature-sprite"), machine = this.root.querySelector(".sorter-art"), home = this.root.querySelector(`.zone-${s.result.label === "Sparkit" ? "glimmer" : "mossback"} .home-drawing`);
      if (creature2 && machine && home) {
        const c = creature2.getBoundingClientRect(), m = machine.getBoundingClientRect(), h = home.getBoundingClientRect(), dx = m.x + m.width / 2 - c.x - c.width / 2, dy = m.y + m.height * 0.22 - c.y - c.height / 2, side = s.result.label === "Sparkit" ? -1 : 1;
        const move = (x, y, scale) => `translate(${x}px,${y}px) scale(${scale})`;
        const flight = this.anim(creature2, [{ transform: move(0, 0, 1), offset: 0 }, { transform: move(dx, dy, 0.55) + " scaleY(.8)", opacity: 1, offset: 0.25 }, { transform: move(dx, dy + m.height * 0.3, 0.55), opacity: 1, offset: 0.32 }, { transform: move(dx, dy + m.height * 0.3, 0.55), opacity: 1, offset: 0.56 }, { transform: move(dx + side * m.width * 0.38, dy + m.height * 0.45, 0.7), opacity: 1, offset: 0.66 }, { transform: move(h.x + h.width / 2 - c.x - c.width / 2, h.bottom - c.bottom, 0.8), opacity: 1, offset: 0.92 }, { transform: move(h.x + h.width / 2 - c.x - c.width / 2, h.bottom - c.bottom + 5, 0.85), opacity: 1, offset: 1 }], { duration: 1600, easing: "ease-in-out", fill: "forwards" });
        this.anim(machine, [{ transform: "scale(1)" }, { transform: "rotate(-2deg) scale(1.03)" }, { transform: "rotate(2deg) scale(1.03)" }, { transform: "rotate(-2deg)" }, { transform: "none" }], { duration: 600, delay: 480 });
        this.anim(machine.querySelector(".lens-glow"), [{ opacity: 0 }, { opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 420 });
        this.anim(machine.querySelector(side < 0 ? ".chute-flash.left" : ".chute-flash.right"), [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 950 });
        machine.querySelectorAll(".machine-spark").forEach((el, i) => this.anim(el, [{ opacity: 0, transform: "translateY(0) scale(.3)" }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: `translate(${(i - 1) * 26}px,-48px) scale(1.4)` }], { duration: 620, delay: 520 + i * 110 }));
        if (s.step === 4) this.anim(machine, [{ transform: "translateX(0)" }, { transform: "translateX(-5px) rotate(-2deg)" }, { transform: "translateX(5px) rotate(2deg)" }, { transform: "none" }], { duration: 240, delay: 1360 });
        await flight?.finished.catch(() => {
        });
      }
    }
    if (token !== this.generation) return;
    this.animations.forEach((a) => a.cancel());
    this.animations = [];
    this.update(s);
    this.root.dataset.sorting = "done";
  }
  state;
  get quiet() {
    return this.motion || this.lowpower || this.staticMode;
  }
  set reduced(value) {
    this.motion = value;
    if (this.quiet) this.animations.forEach((a) => {
      try {
        a.finish();
      } catch {
      }
    });
    this.root.dataset.motion = String(!this.quiet);
    this.root.classList.toggle("quiet", this.quiet);
  }
  get reduced() {
    return this.motion;
  }
  update(s) {
    this.cancel();
    const added = s.step === 2 && this.state?.step === 2 ? s.training.find((id2) => !this.state.training.includes(id2)) : void 0;
    const learned = !!added || s.step === 6 && this.state?.step === 6 && !this.state.training.includes("T") && s.training.includes("T");
    this.state = structuredClone(s);
    this.root.dataset.step = String(s.step);
    this.root.setAttribute("aria-label", steps[s.step - 1].scene);
    if (![1, 2, 3, 4, 6, 7, 8].includes(s.step)) {
      this.root.innerHTML = "";
      return;
    }
    if (s.step === 8) {
      this.root.innerHTML = `<div class="celebration"><div class="confetti" aria-hidden="true"><img src="/art/sparkle.webp" alt="" width="64" height="64"><img class="reward-badge" src="/art/keeper-badge.webp" alt="" width="110" height="110"><img src="/art/sparkle.webp" alt="" width="64" height="64"></div><div class="celebration-cast">${sprite("T")}${sorter()}${sprite("U1")}</div></div>`;
      return;
    }
    const id = s.step === 3 ? "N1" : [4, 6].includes(s.step) ? "T" : s.step === 7 ? testId(s) : void 0;
    const teaching = [2, 6].includes(s.step), done = s.solved.includes(s.step);
    const result = s.result?.label;
    const landed = result === "Sparkit" || result === "Mallow";
    const status = id && result !== (creatures[id].ears === "pointy" ? "Sparkit" : "Mallow") ? "Wrong" : "Correct";
    this.root.innerHTML = `<div class="sort-scene ${landed ? "arrived" : ""}">${house("Sparkit", s.step === 2 && s.training.includes("G1") ? "G1" : landed && result === "Sparkit" ? id : void 0, landed && result === "Sparkit" ? status : "", teaching, done)}<div class="machine-column"><div class="queue">${id && !landed && !teaching ? sprite(id) : ""}</div>${sorter()}</div>${house("Mallow", s.step === 2 && s.training.includes("M1") ? "M1" : landed && result === "Mallow" ? id : void 0, landed && result === "Mallow" ? status : "", teaching, done)}</div>${id && s.step === 7 ? `<p class="scene-traits"><strong>${traits(id).split(", ")[1]}</strong>, ${creatures[id].spots} spots</p>` : ""}`;
    if (landed) {
      this.root.setAttribute("aria-label", `${traits(id)} went to ${result} home. ${status}.`);
    }
    if (learned && !this.quiet) this.anim(this.root.querySelector(".lens-glow"), [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 500 });
    if (added && !this.quiet) this.anim(this.root.querySelector(`[data-home="${added === "G1" ? "Sparkit" : "Mallow"}"] .creature-sprite`), [{ opacity: 0, transform: "translateY(-70px) scale(.6)" }, { opacity: 1, transform: "translateY(0) scale(1)" }], { duration: 850, easing: "ease-out" });
    if (this.staticMode) this.root.querySelectorAll(".sorter-art img").forEach((img) => {
      img.hidden = true;
      img.parentElement?.classList.add("art-failed");
    });
  }
  hitHome(x, y) {
    if (!this.state || ![2, 6].includes(this.state.step)) return;
    const b = document.elementFromPoint(x, y)?.closest("[data-home]");
    if (b) this.onHome?.(b.dataset.home);
  }
}
const apps = [
  { id: "photos", name: "Photos", front: "Groups your photos by face", learned: "Photos people tagged with names.", mistake: "It might mix up two cousins who look alike.", alt: "A photo album with family portraits grouped together" },
  { id: "email", name: "Email", front: "Sorts emails into Inbox or Spam", learned: "Emails people marked as junk mail.", mistake: "It might hide Grandma's ALL CAPS birthday card.", alt: "An email desk with letters sorted into Inbox and Spam" },
  { id: "music", name: "Music", front: "Picks songs you might like", learned: "Songs you played and skipped.", mistake: "It might think a song you started is one you love.", alt: "A music player with headphones and song choices" },
  { id: "voice", name: "Voice helper", front: "Turns speech into words", learned: "Lots of recorded voices.", mistake: "It might mishear accents or voices it heard less.", alt: "A voice helper listening to people speaking" }
];
function appPage(s) {
  const app2 = apps.find((a) => a.id === s.appOpen);
  return `<section class="app-detail" aria-labelledby="app-title"><h1 id="app-title" class="app-title" tabindex="-1">${app2.name}</h1><img class="app-scene" src="/art/app-${app2.id}.webp" alt="${app2.alt}" width="1200" height="800"><dl>${[["What it sorts", app2.front + "."], ["What examples it learned from", app2.learned], ["A mistake it could make", app2.mistake]].map(([title, text]) => `<div><dt>${title}</dt><dd>${text}</dd></div>`).join("")}</dl></section>`;
}
const realApps = (s) => `<p class="explore-label">Tap a card to explore</p><div class="real-apps">${apps.map((app2) => `<button class="app-card ${s.flipped.includes(app2.id) ? "explored" : ""}" data-app-open="${app2.id}"><img src="/art/app-${app2.id}.webp" alt="" width="1200" height="800" loading="lazy"><span><strong>${app2.name}</strong>${s.flipped.includes(app2.id) ? '<small class="explored-mark">✓ Explored</small>' : ""}</span></button>`).join("")}</div><section class="app-question"><div class="playlist" aria-label="Maya’s music app"><strong>Maya tries two songs</strong><div><span aria-hidden="true">♫</span><span>Moon Dance</span><small>⏭ skipped after 0:05</small></div><div><span aria-hidden="true">♫</span><span>Cloud Pop</span><small>⏭ skipped after 0:04</small></div><p>The app: <strong>“More like these!”</strong></p></div><h2 id="music-question">Why does the app keep picking songs Maya skips?</h2><div class="real-choices" role="group" aria-labelledby="music-question">${[["plays", "It thinks every song she started is one she likes"], ["broken", "Her speakers are broken"], ["knows", "It already knows her favourites"]].map(([value, text]) => `<button data-app-answer="${value}" aria-pressed="${s.appPick === value}" ${s.solved.includes(10) ? "disabled" : ""} class="${s.appPick === value ? value === "plays" ? "correct" : "wrong" : ""}">${text}</button>`).join("")}</div></section>`;
const dog = (sand = false, n = 1) => `<div class="dog-photo"><img src="/art/dog-${sand ? "beach" : `grass-${n}`}.webp" alt="${sand ? "Beach dog on sand, wrongly marked not a dog" : `Training photo ${n}: dog on grass`}" width="600" height="440" loading="lazy">${sand ? '<span class="dog-wrong"><b aria-hidden="true">✕</b> Not a dog</span>' : ""}</div>`;
function photoMistake(s) {
  const solved = s.solved.includes(11), choices = s.realClue ? [["grass", "Show it more grass"], ["places", "Show it dogs in lots of places"]] : [["fur", "Fur"], ["grass", "Background / grass"], ["legs", "Four legs"]];
  return `<section class="photo-mistake ${s.feedback.startsWith("×") ? "hint-grass" : ""} ${solved ? "solved" : ""}"><div class="dog-photos"><div class="training-group"><p class="photo-caption">Training photos</p><div class="training-photos">${[1, 2, 3].map((i) => dog(false, i)).join("")}</div></div><div class="beach-photo"><p class="photo-caption">New photo</p>${dog(true)}${solved ? '<strong class="dog-label">Next: train and test</strong>' : ""}</div></div><h2 id="photo-question">${s.realClue ? "Which examples could help?" : "What changed between the training photos and the beach dog?"}</h2><div class="real-choices" role="group" aria-labelledby="photo-question">${choices.map(([value, text]) => `<button data-real="${s.realClue ? "real-fix" : "real-clue"}" data-value="${value}" aria-pressed="${s.realPick === value}" class="${s.realPick === value ? solved ? "correct" : "wrong" : ""}" ${solved ? "disabled" : ""}>${s.attempts.some((a) => a.type === (s.realClue ? "real-fix" : "real-clue") && a.value === value && value !== (s.realClue ? "places" : "grass")) ? `<span aria-label="Tried, not correct">× <s>${text}</s></span>` : text}</button>`).join("")}</div></section>`;
}
const creature = (id) => `<img src="${image(id)}" alt="Creature: ${traits(id)}" width="150" height="150">`;
function bonusScreen(s) {
  const count = s.bonusTests.length, score = s.bonusTests.filter(predictionRight).length, last = s.bonusTests.at(-1), finished = count === 3 && !s.bonusReview;
  return `<section class="bonus-screen" aria-labelledby="bonus-title"><h1 id="bonus-title" class="bonus-title" tabindex="-1">${finished ? "Three checks finished" : "Bonus challenge"}</h1>${count ? `<p class="bonus-score" role="status">${finished ? `You predicted the Sorter correctly ${score} of 3 times` : `Correct predictions: ${score} of ${count} so far`}</p>` : ""}${finished ? `<img class="bonus-badge" src="/art/keeper-badge.webp" alt="" width="150" height="150"><p>Predicting the Sorter is not the same as choosing the right home.</p><p>Better examples can help. Keep testing new cases.</p><button class="primary" data-action="bonus-close">Back to your trainer card</button>` : `<section class="bonus-training" aria-labelledby="bonus-training-title"><h2 id="bonus-training-title">The Sorter only saw these 2</h2><div>${["G1", "M1"].map((id) => `<figure>${creature(id)}<figcaption>→ ${id === "G1" ? "Sparkit" : "Mallow"} home</figcaption></figure>`).join("")}</div></section><p class="bonus-instruction">Predict the Sorter’s choice, not the right home.</p><p class="bonus-progress">Creature ${s.bonusReview ? count : count + 1} of 3</p><div class="bonus-creature">${creature(s.bonusReview ? last.id : testIds[count])}<p>${traits(s.bonusReview ? last.id : testIds[count])}</p></div>${s.bonusReview && last ? `<div class="bonus-response ${predictionRight(last) ? "correct" : "wrong"}" tabindex="-1" role="status"><p><strong>Your prediction:</strong> ${last.guess} home</p><p><strong>The Sorter chose:</strong> ${last.result.label} home</p><p>${predictionRight(last) ? "✓ You predicted the Sorter’s choice!" : "✕ Your guess didn’t match the Sorter."}</p><p>${last.result.label === (creatures[last.id].ears === "pointy" ? "Sparkit" : "Mallow") ? "The Sorter got this one right." : `The Sorter got it wrong: it went by color, but ${creatures[last.id].ears} ears mean ${creatures[last.id].ears === "pointy" ? "Sparkit" : "Mallow"}.`}</p></div><button class="primary" data-action="bonus-next">${count === 3 ? "See your results" : "Next creature"}</button>` : `<div class="bonus-homes" role="group" aria-label="Predict the Sorter’s choice">${["Sparkit", "Mallow"].map((home) => `<button data-bonus-predict="${home}"><img src="/art/home-${home === "Sparkit" ? "glimmer" : "mossback"}.webp" alt="" width="130" height="110"><span>${home} home</span></button>`).join("")}</div>`}`}</section>`;
}
const paths = {
  back: '<path d="m14 6-6 6 6 6M8 12h12"/>',
  arrow: '<path d="m14 6 6 6-6 6M20 12H4"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  print: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7ZM17 11h.01"/>',
  color: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 7h6M12 11h8M12 15h7"/>',
  ears: '<path d="M4 20 7 4l5 7 5-7 3 16M7 16h10"/>',
  spots: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2"/><circle cx="11" cy="18" r="3"/>'
};
const icon = (name) => `<svg class="ui-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
const options = (reduced) => `<div class="header-tools"><button id="options-trigger" class="icon-button" aria-label="More options" aria-haspopup="dialog" aria-expanded="false" aria-controls="lesson-options">⋯</button><div id="lesson-options" class="options-popover" role="dialog" aria-label="More options" hidden><label class="motion-toggle" for="motion"><span class="motion-icon" aria-hidden="true">◐</span><span id="motion-label">Reduce motion</span><input type="checkbox" role="switch" aria-labelledby="motion-label" id="motion" ${reduced ? "checked" : ""}><span class="motion-state" aria-hidden="true"><span class="motion-on">On</span><span class="motion-off">Off</span></span></label><button data-action="restart">${icon("restart")} Start over</button><button data-action="close">${icon("close")} Exit</button></div></div>`;
function setOptions(root2, open, focus = true) {
  const trigger = root2.querySelector("#options-trigger"), panel = root2.querySelector("#lesson-options");
  if (!trigger || !panel) return;
  panel.hidden = !open;
  trigger.setAttribute("aria-expanded", String(open));
  if (focus) (open ? panel.querySelector("input") : trigger)?.focus();
}
function bindOptions(root2) {
  root2.addEventListener("click", (e) => {
    const target = e.target;
    if (target.closest("#options-trigger")) setOptions(root2, !!root2.querySelector("#lesson-options").hidden);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".header-tools")) setOptions(root2, false, false);
  });
  root2.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !root2.querySelector("#lesson-options")?.hidden) {
      e.preventDefault();
      setOptions(root2, false);
    }
  });
  root2.addEventListener("focusout", (e) => {
    if (!root2.querySelector(".header-tools")?.contains(e.relatedTarget)) setOptions(root2, false, false);
  });
}
const keeperBubble = (text) => `<div class="keeper-bubble"><img src="/art/keeper-fern-face.webp" alt="" width="56" height="56"><p class="dialogue" role="heading" aria-level="1" tabindex="-1" data-full="${text.replaceAll('"', "&quot;")}">${text}</p></div>`;
const storyCard = (s) => `<section class="story-intro" aria-label="Keeper Fern's story"><div class="story-art story-art-${s.storyIndex + 1}" ${s.storyIndex === 1 ? "" : 'aria-hidden="true"'}>${s.storyIndex === 0 ? '<img class="story-fern" src="/art/keeper-fern.webp" alt="" width="360" height="333">' : s.storyIndex === 1 ? `<figure class="story-home"><div class="story-home-art"><img src="/art/home-glimmer.webp" alt="Sparkit home" width="240" height="240">${sprite("G1")}</div><figcaption><strong>Sparkit</strong><span>pointy ears</span></figcaption></figure><figure class="story-home"><div class="story-home-art"><img src="/art/home-mossback.webp" alt="Mallow home" width="240" height="240">${sprite("M1")}</div><figcaption><strong>Mallow</strong><span>round ears</span></figcaption></figure>` : `<img class="story-fern" src="/art/keeper-fern.webp" alt="" width="240" height="222"><div class="story-machine"><span class="wonder">?</span>${sorter()}</div>`}</div>${keeperBubble(story[s.storyIndex])}<div class="story-progress" aria-label="Story ${s.storyIndex + 1} of 3"><span>${s.storyIndex + 1} of 3</span><span class="story-dots" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i === s.storyIndex ? "current" : ""}"></i>`).join("")}</span></div><div class="panel-bottom"><button class="primary" data-action="story-next">${s.storyIndex === 2 ? "Let's teach it" : "Next"} ${icon("arrow")}</button><button class="skip-story" data-action="story-skip">Skip story</button></div></section>`;
const grandmaIntro = () => `<section class="grandma-intro" aria-label="Grandma's birthday card"><img class="grandma-portrait" src="/art/grandma.webp" alt="Grandma holding a birthday card with a heart" width="720" height="666"><div class="grandma-story"><div class="grandma-bubble"><strong>Grandma</strong><p class="dialogue" role="heading" aria-level="1" tabindex="-1">It's your birthday! I emailed you a card in BIG LETTERS so you'd see it.</p></div><div class="grandma-context"><p>Your email app has a spam filter. It moves junk mail into a Spam folder.</p><p>It learned that LOTS OF CAPITALS usually means junk, so it hid Grandma's email in Spam.</p></div></div></section>`;
const card = (id, attr = "", status = "", heading = "") => `<${attr ? "button" : "div"} class="creature-card ${status === "Picked" ? "selected" : status === "Wrong" ? "wrong" : status ? "correct" : ""}" ${attr}><img src="${image(id)}" alt="Creature: ${traits(id)}" width="150" height="150"><span class="trait-list">${heading ? heading + ", " : ""}${traits(id).split(", ").slice(1).map((t) => `<span>${t}</span>`).join(", ")}</span>${status ? `<span class="object-mark" role="img" aria-label="${status}">${status === "Picked" ? "Picked" : icon(status === "Wrong" ? "close" : "check")}</span>` : ""}</${attr ? "button" : "div"}>`;
function feedback(s) {
  if (s.step === 12) return "";
  if (s.step === 8) return "Real apps learn from examples too.";
  return s.feedback;
}
function content(s, selected) {
  const solved = s.solved.includes(s.step);
  switch (s.step) {
    case 3:
    case 4:
    case 7:
      return `<div class="prediction"><p>${s.step === 7 ? `Check ${s.testIndex + 1} of 3 · ${s.testIndex === 2 ? "You taught this one — check again" : "New to the Sorter"}` : "Where will the Sorter send it?"}</p><div class="real-choices" role="group" aria-label="Predict the Sorter’s choice">${["Sparkit", "Mallow"].map((home) => `<button data-predict="${home}" aria-pressed="${s.predictions[s.step] === home}" ${s.result ? "disabled" : ""}>${home} home</button>`).join("")}</div></div>`;
    case 2:
      return `<p id="teach-instructions" class="sr-only">Drag each creature into the scene to its home. Or select a creature, then a home, using tap, Enter or Space.</p><p class="teach-count" role="status">Sorter learned ${s.training.length} of 2</p><div class="interaction teaching"><div class="teach-waiting" aria-label="Creatures waiting for a home">${["M1", "G1"].map((id) => `<div class="waiting-slot" data-waiting="${id}">${s.training.includes(id) ? '<span class="taught-placeholder">Done ✓</span>' : card(id, `data-creature="${id}" aria-pressed="${selected === id}" aria-describedby="teach-instructions"`, selected === id ? "Picked" : "")}</div>`).join("")}</div></div>`;
    case 5: {
      const last = s.attempts.filter((a) => a.type === "clue").at(-1);
      return `<div class="interaction evidence ${solved ? "revealed" : ""}">${["G1", "M1", "T"].map((id) => `<div class="memory-pair ${id === "T" ? "tricky" : ""}">${id === "T" ? `<span class="wrong-home">${icon("close")} Wrong home</span>` : ""}<div class="pair-art">${sprite(id)}<span aria-hidden="true">→</span><img src="/art/home-${id === "G1" ? "glimmer" : "mossback"}.webp" alt="" width="100" height="100"></div><p>${traits(id)}<br>→ ${id === "G1" ? "Sparkit" : "Mallow"} home</p></div>`).join("")}</div><div class="clues">${["color", "ears", "spots"].map((x) => `<button data-clue="${x}" class="${solved && x === "color" ? "correct" : !solved && last?.type === "clue" && last.clue === x ? "wrong" : ""}" ${solved ? "disabled" : ""}>${x[0].toUpperCase() + x.slice(1)}${solved && x === "color" ? icon("check") : !solved && last?.type === "clue" && last.clue === x ? icon("close") : ""}</button>`).join("")}</div>`;
    }
    case 6:
      return `<p id="teach-instructions" class="sr-only">Drag a creature into the scene to the home matching its ears. Or select a creature, then a home, using tap, Enter or Space.</p>` + (solved ? `<div class="rule-visual">color → ears</div>` : `<div class="interaction teaching"><div class="teach-waiting repair-tray" aria-label="New examples waiting for a home">${["R1", "T", "R3"].map((id) => `<div class="waiting-slot" data-waiting="${id}">${card(id, `data-creature="${id}" data-pick="repair" data-value="${id}" aria-pressed="${selected === id}" aria-describedby="teach-instructions"`, selected === id ? "Picked" : "")}</div>`).join("")}</div></div>`);
    case 9: {
      if (!s.grandmaSeen) return grandmaIntro();
      const prediction = classifyMail(s.mailFixed ? [...mailExamples, { text: gameMessage, label: "Inbox" }] : mailExamples, grandma);
      return `<div class="interaction mail-panel" data-mail-tray="${prediction.label}"><div class="email grandma ${s.mailFixed ? "rescued" : "wrong"}"><img class="grandma-avatar" src="/art/grandma-face.webp" alt="Grandma" width="256" height="256"><strong>Grandma: HAPPY BIRTHDAY!!</strong><span class="mail-folder">${s.mailFixed ? "Inbox" : "📁 In Spam"}</span></div>${s.mailFixed ? `<div class="email"><strong>A friend: ${gameMessage}</strong></div>` : `<p class="mail-info">Spam = junk mail folder.<br>The filter thinks ALL CAPS means junk. Pick a friendly message in ALL CAPS to teach it.</p><div class="email-choices">${mailChoices.map((m) => `<button class="email ${s.mailPick === m.id ? s.feedback.startsWith("×") ? "wrong" : "selected" : ""}" data-pick="mail" data-value="${m.id}" aria-pressed="${s.mailPick === m.id && !s.feedback.startsWith("×")}"><span>${m.sender}: <strong>${m.text}</strong></span>${s.mailPick === m.id ? `<span class="object-mark" role="img" aria-label="${s.feedback.startsWith("×") ? "Wrong" : "Picked"}">${s.feedback.startsWith("×") ? icon("close") : "●"}</span>` : ""}</button>`).join("")}</div>`}</div>`;
    }
    case 10:
      return s.appOpen ? appPage(s) : realApps(s);
    case 11:
      return photoMistake(s);
    case 12:
      if (s.bonusOpen) return bonusScreen(s);
      return `<section class="keeper-card interaction"><div class="certificate"><div class="badge" aria-hidden="true"><img src="/art/keeper-badge.webp" alt="" width="150" height="150"></div><div class="certificate-creatures">${sprite("T")}${sprite("U1")}</div><h2>AI Trainer</h2><p>Lesson 1 · Teach the Sorter</p></div><div class="takeaways"><ol><li>The Sorter learns clues from examples.</li><li>It can learn the wrong clue.</li><li>Better examples can help. Keep testing new cases.</li></ol><p>Chatbots, feeds and face filters also learn patterns from examples — and can learn the wrong ones.</p></div></section><section class="bonus"><button data-action="bonus">Try the bonus challenge</button></section>`;
    default:
      return "";
  }
}
function action(s, busy) {
  if (s.step === 9 && !s.grandmaSeen) return `<button class="primary" data-action="grandma-start">Help Grandma ${icon("arrow")}</button>`;
  const solved = s.solved.includes(s.step);
  let label = "", attrs = 'data-action="next"', disabled = !solved;
  if ([3, 4, 7].includes(s.step) && !solved) {
    label = s.step === 7 && s.result ? "Next test" : "Run the Sorter";
    attrs = s.step === 7 && s.result ? 'data-action="test-next"' : 'data-action="run"';
    disabled = busy || !s.result && !s.predictions[s.step];
  } else if (s.step === 9 && !solved) {
    label = "Teach the filter";
    attrs = 'data-action="mail"';
    disabled = !s.mailPick || s.feedback.startsWith("×");
  } else label = ["Start", "Try it yourself", "Try another creature", "Find out why", "Try a new example", "Test someone new", "Celebrate", "Help Grandma", "Explore real apps", "Try a photo app", "Get your trainer card"][s.step - 1] || "";
  if (s.step === 12) return `<div class="completion-actions"><button data-action="print">${icon("print")} Print your AI Trainer card</button><button data-action="restart" class="primary">${icon("restart")} Play again</button></div>`;
  return `<button class="primary" ${attrs} ${disabled ? "disabled" : ""}>${busy ? 'Sorting…<i class="sorting-spinner" aria-hidden="true"></i>' : label + icon("arrow")}</button>${disabled && s.step === 10 ? `<p class="cta-helper" aria-live="polite">Answer the music question</p>` : disabled && s.step === 11 ? '<p class="cta-helper">Find the right answer to continue</p>' : ""}`;
}
function render(root2, s, selected, reduced, busy, dropFeedback = "") {
  const stage = document.querySelector("#stage");
  const copy = { ...steps[s.step - 1] }, solved = s.solved.includes(s.step);
  if (s.step === 4 && solved) {
    copy.title = "That's the wrong place!";
    copy.text = keeperResults.wrongHome;
  }
  if (s.step === 6 && solved) {
    copy.title = "The Sorter learned a new clue!";
    copy.text = keeperResults.repaired;
  }
  if (s.step === 9 && s.mailFixed) {
    copy.title = "Grandma's email is back in the Inbox!";
    copy.text = keeperResults.rescued;
  }
  if (s.step === 2 && solved) copy.text = keeperResults.taught;
  if (s.step === 11 && solved) copy.text = "Better examples can help. Keep testing.";
  const app2 = s.step === 10 && !!s.appOpen, message = app2 ? "" : dropFeedback || feedback(s), bonus = s.step === 12 && s.bonusOpen;
  root2.innerHTML = `<header class="topbar"><button class="back" data-action="${app2 ? "app-close" : bonus ? "bonus-close" : "back"}" ${s.step === 1 ? "disabled" : ""}>${icon("back")} Back</button><div class="progress" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="12" aria-valuenow="${s.step}" aria-valuetext="Step ${s.step} of 12"><span class="progress-fill progress-${s.step}"></span></div>${options(reduced)}</header><main id="lesson" class="lesson-panel ${app2 ? "app-page" : bonus ? "bonus-page" : ""}" tabindex="-1" data-step="${s.step}"><h1 ${bonus || app2 ? "hidden" : ""} class="${s.step === 10 ? "real-title" : "sr-only"}" tabindex="-1">${copy.title}</h1>${bonus || app2 || s.step === 9 && !s.grandmaSeen ? "" : s.step === 1 && !s.storySeen ? storyCard(s) : keeperBubble(copy.text)}<div class="stage-slot interaction" ${[1, 2, 3, 4, 6, 7, 8].includes(s.step) && (s.step !== 1 || s.storySeen) ? "" : "hidden"}></div><div class="activities">${content(s, selected)}</div>${message ? `<div class="feedback ${message.startsWith("×") ? "retry" : ""}" role="status">${/^[✓×]/.test(message) ? icon(message.startsWith("✓") ? "check" : "close") : ""}<span>${message.replace(/^[✓×]\s*/, "")}</span></div>` : ""}<div class="panel-bottom">${app2 ? '<button class="primary" data-action="app-close">Back to real apps</button>' : bonus || s.step === 1 && !s.storySeen ? "" : action(s, busy)}</div></main><dialog class="exit-dialog"><h2>Lesson paused</h2><p>Your progress is saved on this device. You can close this tab and come back later.</p><button data-action="resume" class="primary">Keep learning ${icon("arrow")}</button></dialog>`;
  if ([2, 6].includes(s.step)) root2.querySelector(".stage-slot").before(root2.querySelector(".activities"));
  if (stage) root2.querySelector(".stage-slot").append(stage);
  if (s.step === 10 && message) root2.querySelector(".app-question").append(root2.querySelector(".feedback"));
  if (s.step === 9 && s.mailPick && !s.mailFixed) root2.querySelector(`[data-value="${s.mailPick}"]`)?.after(root2.querySelector(".feedback") || document.createTextNode(""));
}
const visibleElapsed = (start, end) => Math.max(0, Math.min(72e5, end - start));
const TELEMETRY_KEY = "ml-l1-telemetry-v1";
const SESSION_CAP = 200;
const STUCK_THRESHOLDS = { consecutiveWrong: 2, idleMs: 3e4, screenMs: 9e4, perStep: {} };
const thresholds = (step) => ({ ...STUCK_THRESHOLDS, ...STUCK_THRESHOLDS.perStep[step] });
function createSession(now, width, random) {
  const bytes = random(new Uint8Array(6));
  return { id: "K-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(""), started: new Date(now).toISOString(), device: width <= 800 ? "phone" : "desktop", events: [] };
}
function outcomeEvents(before, after, action2) {
  const out = [];
  const attempt = after.attempts.length > before.attempts.length;
  const kidAction = before.step === 10 && action2.type === "app-answer" || before.step === 9 && action2.type === "mail" || before.step === 11 && ["real-clue", "real-fix"].includes(action2.type) || before.step === 2 && action2.type === "place" && ["G1", "M1"].includes(action2.id) || before.step === 5 && action2.type === "clue" || before.step === 6 && action2.type === "repair" && ["R1", "R3", "T"].includes(action2.id);
  if (attempt && kidAction && after.feedback.startsWith("×")) out.push({ type: "wrong" });
  if (!before.solved.includes(before.step) && after.solved.includes(before.step)) out.push({ type: "correct" });
  return out;
}
function summarize(session) {
  const rows = /* @__PURE__ */ new Map(), streak = /* @__PURE__ */ new Map();
  let active = null;
  const row = (step) => {
    if (!rows.has(step)) rows.set(step, { step, seconds: 0, wrong: 0, maxConsecutiveWrong: 0, keeperOpens: 0, idleCount: 0, stuck: false });
    return rows.get(step);
  };
  const close = (t) => {
    if (active) {
      row(active.step).seconds += visibleElapsed(active.t, t) / 1e3;
      active = null;
    }
  };
  for (const e of session.events) {
    const r = row(e.step), cfg = thresholds(e.step);
    if (e.type === "step_enter") {
      close(e.t);
      active = { step: e.step, t: e.t };
      streak.set(e.step, 0);
    }
    if (e.type === "step_leave" || e.type === "page_hidden") close(e.t);
    if (e.type === "wrong") {
      r.wrong++;
      const n = e.streak ?? (streak.get(e.step) || 0) + 1;
      streak.set(e.step, n);
      r.maxConsecutiveWrong = Math.max(r.maxConsecutiveWrong, n);
    }
    if (e.type === "correct" || e.type === "restart") streak.set(e.step, 0);
    if (e.type === "keeper_open") r.keeperOpens++;
    if (e.type === "idle") {
      r.idleCount++;
      if (e.unsolved && (e.duration || 0) >= cfg.idleMs) r.stuck = true;
    }
  }
  close(session.events.at(-1)?.t || 0);
  const steps2 = [...rows.values()].sort((a, b) => a.step - b.step).map((r) => ({ ...r, stuck: r.stuck || r.maxConsecutiveWrong >= thresholds(r.step).consecutiveWrong || r.seconds * 1e3 > thresholds(r.step).screenMs }));
  const completed = session.events.some((e) => e.type === "complete");
  return { id: session.id, device: session.device, started: session.started, completed, quitStep: completed ? null : session.events.at(-1)?.step ?? null, totalSeconds: steps2.reduce((n, s) => n + s.seconds, 0), steps: steps2 };
}
function aggregate(sessions) {
  const all = sessions.map(summarize);
  return Array.from({ length: 12 }, (_, i) => {
    const step = i + 1, rows = all.flatMap((s) => s.steps.filter((r) => r.step === step));
    return { step, sessions: rows.length, avgSeconds: rows.length ? rows.reduce((n, r) => n + r.seconds, 0) / rows.length : 0, percentStuck: rows.length ? 100 * rows.filter((r) => r.stuck).length / rows.length : 0, wrong: rows.reduce((n, r) => n + r.wrong, 0), keeperOpens: rows.reduce((n, r) => n + r.keeperOpens, 0) };
  });
}
function csvCell(value) {
  let s = String(value ?? "");
  if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}
function toCSV(sessions) {
  return [["id", "device", "started", "completed", "quit_step", "total_seconds", "step", "seconds", "wrong", "max_consecutive_wrong", "keeper_opens", "idle_count", "stuck"], ...sessions.flatMap((s) => {
    const a = summarize(s);
    return a.steps.map((r) => [a.id, a.device, a.started, a.completed ? "yes" : "no", a.quitStep, a.totalSeconds.toFixed(1), r.step, r.seconds.toFixed(1), r.wrong, r.maxConsecutiveWrong, r.keeperOpens, r.idleCount, r.stuck ? "yes" : "no"]);
  })].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
const types = ["step_enter", "step_leave", "wrong", "correct", "keeper_open", "keeper_close", "idle", "page_hidden", "page_visible", "back", "restart", "complete"];
class SessionStore {
  constructor(storage) {
    this.storage = storage;
    try {
      const raw = storage().getItem(TELEMETRY_KEY);
      if (!raw) return;
      const data2 = JSON.parse(raw);
      if (!Array.isArray(data2)) throw Error();
      this.sessions = data2.slice(-SESSION_CAP).map((s) => {
        if (!/^K-[0-9A-F]{12}$/.test(s.id) || !Number.isFinite(Date.parse(s.started)) || !["phone", "desktop"].includes(s.device) || !Array.isArray(s.events)) throw Error();
        let last = 0;
        const events = s.events.map((e) => {
          if (!types.includes(e.type) || !Number.isFinite(e.t) || e.t < last || !Number.isInteger(e.step) || e.step < 1 || e.step > 12) throw Error();
          last = e.t;
          const clean = { t: e.t, step: e.step, type: e.type };
          if (e.type === "idle") {
            if (!Number.isFinite(e.duration) || e.duration < 0) throw Error();
            clean.duration = e.duration;
            clean.unsolved = e.unsolved === true;
          }
          if ((e.type === "wrong" || e.type === "step_leave") && Number.isInteger(e.streak) && e.streak >= 0) clean.streak = e.streak;
          return clean;
        });
        return { id: s.id, started: new Date(s.started).toISOString(), device: s.device, events };
      });
    } catch {
      this.error = true;
      this.damaged = true;
    }
  }
  storage;
  sessions = [];
  error = false;
  damaged = false;
  save(session) {
    this.sessions = [...this.sessions.filter((s) => s.id !== session.id), structuredClone(session)].slice(-SESSION_CAP);
    return this.flush();
  }
  flush() {
    if (this.damaged) return false;
    try {
      this.storage().setItem(TELEMETRY_KEY, JSON.stringify(this.sessions));
      this.error = false;
      return true;
    } catch {
      this.error = true;
      return false;
    }
  }
  clear() {
    try {
      this.storage().removeItem(TELEMETRY_KEY);
      this.sessions = [];
      this.error = false;
      this.damaged = false;
      return true;
    } catch {
      this.error = true;
      return false;
    }
  }
}
class Recorder {
  constructor(session, store, now, state) {
    this.session = session;
    this.store = store;
    this.now = now;
    this.state = state;
    this.lastInput = this.time();
    const last = session.events.filter((e) => e.type === "step_leave").at(-1);
    if (last?.step === state().step) this.wrongStreak = last.streak ?? 0;
  }
  session;
  store;
  now;
  state;
  entered = false;
  lastInput;
  idleLogged = false;
  noteOpen = false;
  wrongStreak = 0;
  time() {
    return Math.max(this.session.events.at(-1)?.t || 0, this.now() - Date.parse(this.session.started));
  }
  event(type, extra = {}) {
    this.session.events.push({ t: this.time(), step: this.state().step, type, ...extra });
  }
  enter() {
    if (this.entered) return;
    this.entered = true;
    this.lastInput = this.time();
    this.idleLogged = false;
    this.event("step_enter");
    if (this.state().step === 12 && !this.session.events.some((e) => e.type === "complete")) this.event("complete");
    this.flush();
  }
  leave() {
    if (!this.entered) return;
    this.checkIdle();
    this.keeper(false);
    this.event("step_leave", { streak: this.wrongStreak });
    this.entered = false;
    this.flush();
  }
  input() {
    this.checkIdle();
    this.lastInput = this.time();
    this.idleLogged = false;
  }
  checkIdle() {
    const duration = this.time() - this.lastInput;
    if (this.entered && !this.idleLogged && !this.state().solved.includes(this.state().step) && this.state().step !== 12 && duration >= thresholds(this.state().step).idleMs) {
      this.event("idle", { duration, unsolved: true });
      this.idleLogged = true;
      this.flush();
    }
  }
  keeper(open) {
    if (open === this.noteOpen) return;
    this.noteOpen = open;
    this.event(open ? "keeper_open" : "keeper_close");
    this.flush();
  }
  action(before, after, action2) {
    if (action2.type === "back") this.event("back");
    for (const e of outcomeEvents(before, after, action2)) {
      if (e.type === "wrong") this.event("wrong", { streak: ++this.wrongStreak });
      else this.event(e.type);
    }
    if (after.attempts.length > before.attempts.length && after.feedback.startsWith("✓")) this.wrongStreak = 0;
    if (before.step !== after.step) {
      this.leave();
      this.wrongStreak = 0;
    }
    this.flush();
  }
  restart() {
    this.event("restart");
    this.leave();
    this.wrongStreak = 0;
  }
  hidden() {
    this.leave();
    this.event("page_hidden");
    this.flush();
  }
  visible() {
    this.event("page_visible");
    this.enter();
  }
  flush() {
    const snapshot = structuredClone(this.session);
    if (this.entered) snapshot.events.push({ t: this.time(), step: this.state().step, type: "step_leave", streak: this.wrongStreak });
    this.store.save(snapshot);
  }
}
const noLog = true; // Public build: facilitator telemetry disabled.
const make = () => createSession(Date.now(), innerWidth, (bytes) => {
  const random = crypto.getRandomValues(new Uint8Array(bytes.length));
  bytes.set(random);
  return bytes;
});
function track(getState) {
  if (noLog) return void 0;
  try {
    const store = new SessionStore(() => localStorage), existing = store.sessions.at(-1);
    const recorder = new Recorder(existing ?? make(), store, () => Date.now(), getState);
    recorder.enter();
    for (const event of ["pointerdown", "pointermove", "keydown"]) document.addEventListener(event, () => recorder.input(), { passive: true });
    setInterval(() => {
      if (!document.hidden) {
        recorder.checkIdle();
        recorder.flush();
      }
    }, 1e3);
    document.addEventListener("visibilitychange", () => document.hidden ? recorder.hidden() : recorder.visible());
    window.addEventListener("pagehide", () => recorder.hidden());
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) recorder.visible();
    });
    return recorder;
  } catch {
    return void 0;
  }
}
const escape = (v) => String(v ?? "—").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
function table(label, headers, rows) {
  return `<div class="report-scroll" role="region" aria-label="${label}" tabindex="0"><table><caption>${label}</caption><thead><tr>${headers.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((v, i) => i ? `<td>${escape(v)}</td>` : `<th scope="row">${escape(v)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function download(content2, type, extension) {
  const url = URL.createObjectURL(new Blob([content2], { type })), a = document.createElement("a");
  a.href = url;
  a.download = `lesson-1-sessions.${extension}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
function facilitator(app2) {
  document.body.classList.add("facilitator");
  document.title = "Facilitator · Sanctuary Sorter";
  const skip = document.querySelector(".skip");
  if (skip) skip.textContent = "Skip to report";
  const store = noLog ? void 0 : new SessionStore(() => localStorage);
  let message = "";
  const paint = () => {
    const sessions = store?.sessions ?? [], reports = sessions.map(summarize);
    app2.innerHTML = `<main id="lesson" tabindex="-1" class="facilitator-panel"><header><p class="report-kicker">SANCTUARY SORTER · LOCAL TEST NOTES</p><h1>Where do keepers get stuck?</h1><p>Anonymous sessions on this browser only. Export before clearing. Use one lesson tab at a time.</p></header><div class="report-actions"><button data-report="new" ${noLog ? "disabled" : ""}>Start new tester</button><button data-report="csv" ${!sessions.length ? "disabled" : ""}>Download CSV</button><button data-report="json" ${!sessions.length ? "disabled" : ""}>Download JSON</button><button data-report="clear" ${noLog ? "disabled" : ""}>Clear all data</button></div><p role="status">${escape(noLog ? "Logging disabled by ?nolog. No tracking data is read or written." : message || (store?.error ? "Storage unavailable or damaged. Reports may be incomplete; do not start testing until storage works." : "No names, answers or typing are recorded. No data is sent anywhere."))}</p><section aria-labelledby="sessions-title"><h2 id="sessions-title">Sessions <span>(${sessions.length})</span></h2>${sessions.length ? table("Sessions on this device", ["Tester", "Device", "Started (UTC)", "Completed?", "Quit step", "Total seconds", "Stuck screens"], reports.map((r) => [r.id, r.device, r.started, r.completed ? "yes" : "no", r.quitStep, r.totalSeconds.toFixed(1), r.steps.filter((s) => s.stuck).map((s) => s.step).join(", ") || "None"])) : "<p>No sessions saved yet. Start a new tester to begin.</p>"}</section><section aria-labelledby="screens-title"><h2 id="screens-title">Across screens</h2><p>Average time and % stuck include only testers who visited that screen. Hidden-tab time is excluded.</p>${table("Per-screen totals", ["Screen", "Testers", "Avg seconds", "% stuck", "Wrong tries", "Keeper opens"], aggregate(sessions).map((r) => [r.step, r.sessions, r.avgSeconds.toFixed(1), r.percentStuck.toFixed(0) + "%", r.wrong, r.keeperOpens]))}</section><section aria-labelledby="detail-title"><h2 id="detail-title">Session screen detail</h2>${table("Per-tester screen results", ["Tester", "Screen", "Seconds", "Wrong tries", "Max wrong streak", "Keeper opens", "Idle count", "Stuck?"], reports.flatMap((r) => r.steps.map((s) => [r.id, s.step, s.seconds.toFixed(1), s.wrong, s.maxConsecutiveWrong, s.keeperOpens, s.idleCount, s.stuck ? "yes" : "no"])))}</section><p class="report-footnote">Stuck is a review flag, not a judgment of ability. Downloaded files stay wherever you save them. Clear all data removes lesson progress, motion preference and tracking from this browser, not downloaded files.</p></main>`;
  };
  app2.addEventListener("click", (e) => {
    const button = e.target.closest("[data-report]");
    if (!button || button.disabled || !store) return;
    const action2 = button.dataset.report;
    if (action2 === "csv") download(toCSV(store.sessions), "text/csv;charset=utf-8", "csv");
    if (action2 === "json") download(JSON.stringify(store.sessions, null, 2), "application/json", "json");
    if (action2 === "new") {
      try {
        const session = make();
        localStorage.setItem(KEY, JSON.stringify({ version: 3, actions: [] }));
        if (!store.save(session)) throw Error();
        const params = new URLSearchParams(location.search);
        params.delete("facilitator");
        location.search = params.toString();
      } catch {
        message = "Could not start a tester: browser storage or secure randomness is unavailable.";
        paint();
      }
    }
    if (action2 === "clear" && confirm("Delete all local tester sessions, lesson progress and motion preference? Downloaded files are not deleted.")) {
      try {
        localStorage.removeItem(KEY);
        localStorage.removeItem("ml-reduce-motion");
        if (!store.clear()) throw Error();
        message = "All local lesson data cleared.";
      } catch {
        message = "Could not clear all data. Check browser storage permissions.";
      }
      paint();
    }
  });
  paint();
}
function optedOut(search, nav, dnt) {
  return new URLSearchParams(search).has("nolog") || nav.globalPrivacyControl === true || ["1", "yes"].includes(nav.doNotTrack || "") || ["1", "yes"].includes(dnt || "");
}
class LessonAnalytics {
  constructor(o) {
    this.o = o;
    this.key = "ml-attempt-v1:" + o.lessonId;
    this.step = o.step;
    this.visible = o.visible;
    this.since = o.now();
    this.saved = this.fresh();
    if (o.step === o.stepCount) {
      this.ended = true;
      this.remove();
      return;
    }
    let restored = false;
    try {
      const s = JSON.parse(o.storage.getItem(this.key) || "null");
      if (s && /^[a-f0-9]{16}$/.test(s.id) && Number.isSafeInteger(s.seq) && s.seq >= 0 && s.seq < 1e9 && Number.isFinite(s.total) && s.total >= 0 && s.total <= 72e5 && s.steps && typeof s.steps === "object" && Object.entries(s.steps).every(([k, v]) => +k >= 1 && +k <= o.stepCount && Number.isFinite(v) && Number(v) >= 0 && Number(v) <= 72e5)) {
        this.saved = s;
        restored = true;
      }
    } catch {
    }
    this.event(restored ? "resume" : "attempt_start");
    if (!restored && o.resumed) this.event("resume");
    this.event("step_enter");
  }
  o;
  saved;
  step;
  visible;
  since;
  ended = false;
  queue = [];
  sending = false;
  key;
  fresh() {
    return { id: this.o.random(), seq: 0, total: 0, steps: {} };
  }
  remove() {
    try {
      this.o.storage.removeItem(this.key);
    } catch {
    }
  }
  save() {
    try {
      this.o.storage.setItem(this.key, JSON.stringify(this.saved));
    } catch {
    }
  }
  checkpoint() {
    if (this.ended) return;
    const now = this.o.now(), delta = this.visible ? visibleElapsed(this.since, now) : 0;
    this.since = now;
    this.saved.total = Math.min(72e5, this.saved.total + delta);
    this.saved.steps[this.step] = Math.min(72e5, (this.saved.steps[this.step] || 0) + delta);
    this.save();
  }
  event(type) {
    if (this.ended) return;
    this.checkpoint();
    this.queue.push({ v: 1, lesson: this.o.lessonId, build: this.o.build, attempt: this.saved.id, seq: ++this.saved.seq, step: this.step, type, active_ms: type === "complete" ? this.saved.total : this.saved.steps[this.step] || 0, device: this.o.device });
    this.queue = this.queue.slice(-100);
    this.save();
    if (this.queue.length >= 25) this.flush();
  }
  action(before, after, action2) {
    if (this.ended) return;
    for (const e of outcomeEvents(before, after, action2)) if (e.type === "wrong") this.event("wrong");
    if (before.step !== after.step) {
      if (after.step > before.step) this.event("step_done");
      this.checkpoint();
      this.step = after.step;
      this.event("step_enter");
      if (this.step === this.o.stepCount) {
        this.event("complete");
        this.ended = true;
        this.remove();
        this.flush();
      }
    }
  }
  keeper(open) {
    if (open) this.event("keeper_open");
  }
  hidden() {
    if (!this.visible) return;
    this.event("leave");
    this.visible = false;
    this.flush(true);
  }
  shown() {
    if (this.visible || this.ended) return;
    this.since = this.o.now();
    this.visible = true;
    this.event("resume");
    this.event("step_enter");
  }
  restart() {
    this.event("restart");
    this.checkpoint();
    this.saved = this.fresh();
    this.step = 1;
    this.since = this.o.now();
    this.ended = false;
    this.event("attempt_start");
    this.event("step_enter");
    this.flush();
  }
  tick() {
    if (this.visible && !this.ended) this.event("step_enter");
    this.flush();
  }
  flush(beacon = false) {
    this.checkpoint();
    if (!this.queue.length) return;
    if (this.sending && !beacon) return;
    const batch = this.queue.slice(0, 25);
    this.sending = true;
    try {
      void this.o.send(batch, beacon).then((ok) => {
        if (ok) {
          const keys = new Set(batch.map((e) => e.attempt + ":" + e.seq));
          this.queue = this.queue.filter((e) => !keys.has(e.attempt + ":" + e.seq));
          this.sending = false;
          if (this.queue.length) this.flush(beacon);
        }
      }).catch(() => {
      }).finally(() => {
        this.sending = false;
      });
    } catch {
      this.sending = false;
    }
  }
}
function learn(getState, resumed, config) {
  try {
    if (optedOut(location.search, navigator, window.doNotTrack)) return void 0;
    const recorder = new LessonAnalytics({ ...config, step: getState().step, resumed, visible: !document.hidden, device: innerWidth <= 800 ? "phone" : "desktop", storage: localStorage, now: () => performance.now(), random: () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join(""), send: async (events, beacon) => {
      if (optedOut(location.search, navigator)) return false;
      const body = JSON.stringify({ events });
      if (beacon && navigator.sendBeacon("/api/learn", new Blob([body], { type: "application/json" }))) return true;
      return (await fetch("/api/learn", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true, credentials: "omit", referrerPolicy: "no-referrer" })).ok;
    } });
    const safe = (fn) => {
      try {
        fn();
      } catch {
      }
    };
    setInterval(() => safe(() => recorder.tick()), 15e3);
    document.addEventListener("visibilitychange", () => safe(() => document.hidden ? recorder.hidden() : recorder.shown()));
    window.addEventListener("pagehide", () => safe(() => recorder.hidden()));
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) safe(() => recorder.shown());
    });
    document.addEventListener("toggle", (e) => {
      const target = e.target;
      if (target instanceof HTMLDetailsElement && target.classList.contains("keeper-note")) safe(() => recorder.keeper(target.open));
    }, true);
    return { action: (before, after, action2) => safe(() => recorder.action(before, after, action2)), restart: () => safe(() => recorder.restart()) };
  } catch {
    return void 0;
  }
}
function teachingDrag(root2, place, reduced, onPick) {
  let cancelGesture, suppressClick = false;
  const effects = /* @__PURE__ */ new Set();
  const reset = () => {
    cancelGesture?.();
    cancelGesture = void 0;
    for (const stop of effects) stop();
    effects.clear();
  };
  root2.addEventListener("click", (e) => {
    if (suppressClick && e.detail !== 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressClick = false;
    }
  }, true);
  root2.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const source = e.target.closest(".teaching [data-creature]");
    if (!source || source.disabled) return;
    reset();
    suppressClick = false;
    const id = source.dataset.creature, origin = source.getBoundingClientRect(), startX = e.clientX, startY = e.clientY, controller = new AbortController();
    let clone, home = null, dx = 0, dy = 0;
    source.setPointerCapture(e.pointerId);
    const transform = (x, y) => `translate(${x}px,${y}px) scale(1)${reduced() ? "" : " rotate(-3deg)"}`;
    const clear = () => {
      controller.abort();
      root2.classList.remove("is-dragging");
      source.classList.remove("drag-ghost");
      home?.classList.remove("drag-over");
      clone?.remove();
      if (source.hasPointerCapture(e.pointerId)) source.releasePointerCapture(e.pointerId);
      cancelGesture = void 0;
    };
    cancelGesture = clear;
    const target = (x, y) => document.elementFromPoint(x, y)?.closest(".sort-scene [data-home]:not(:disabled)") || null;
    root2.addEventListener("pointermove", (move) => {
      if (move.pointerId !== e.pointerId) return;
      dx = move.clientX - startX;
      dy = move.clientY - startY;
      if (!clone && Math.hypot(dx, dy) < 6) return;
      move.preventDefault();
      if (!clone) {
        onPick?.(id);
        clone = source.cloneNode(true);
        clone.removeAttribute("data-creature");
        clone.removeAttribute("aria-describedby");
        clone.setAttribute("aria-hidden", "true");
        clone.setAttribute("tabindex", "-1");
        clone.classList.add("drag-clone");
        Object.assign(clone.style, { left: `${origin.left}px`, top: `${origin.top}px`, width: `${origin.width}px`, height: `${origin.height}px` });
        document.body.append(clone);
        source.classList.add("drag-ghost");
        root2.classList.add("is-dragging");
      }
      clone.style.transform = transform(dx, dy);
      home?.classList.remove("drag-over");
      home = target(move.clientX, move.clientY);
      home?.classList.add("drag-over");
    }, { signal: controller.signal });
    const finish = (up, cancelled = false) => {
      if (up.pointerId !== e.pointerId) return;
      const floating = clone, destination = cancelled ? null : target(up.clientX, up.clientY), homeName = destination?.dataset.home;
      clear();
      if (!floating) return;
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
      const accepted = homeName ? place(id, homeName) : false;
      if (accepted) return;
      document.body.append(floating);
      const retry = homeName ? root2.querySelector(`[data-home="${homeName}"]`) : null;
      retry?.classList.add("drop-retry");
      const animations = [];
      let timer = 0;
      const stop = () => {
        clearTimeout(timer);
        animations.forEach((a) => a.cancel());
        floating.remove();
        retry?.classList.remove("drop-retry");
        effects.delete(stop);
      };
      effects.add(stop);
      if (reduced()) {
        floating.remove();
        timer = window.setTimeout(stop, 300);
        return;
      }
      const frames = homeName ? [{ transform: transform(dx, dy), offset: 0 }, { transform: transform(dx - 9, dy), offset: 0.15 }, { transform: transform(dx + 9, dy), offset: 0.3 }, { transform: transform(dx, dy), offset: 0.45 }, { transform: "translate(0px,0px)", offset: 1 }] : [{ transform: transform(dx, dy) }, { transform: "translate(0px,0px)" }];
      animations.push(floating.animate(frames, { duration: homeName ? 360 : 200, easing: "ease-out", fill: "forwards" }));
      timer = window.setTimeout(stop, homeName ? 360 : 200);
    };
    root2.addEventListener("pointerup", (up) => finish(up), { signal: controller.signal });
    root2.addEventListener("pointercancel", (up) => finish(up, true), { signal: controller.signal });
    root2.addEventListener("lostpointercapture", () => {
      if (cancelGesture) clear();
    }, { signal: controller.signal });
  });
  root2.addEventListener("dragstart", (e) => {
    if (e.target.closest(".teaching")) e.preventDefault();
  });
  return reset;
}
function rememberFocus(root2) {
  const active = document.activeElement;
  if (!active || !root2.contains(active)) return;
  return active.id ? `#${active.id}` : active.matches("button") ? "button" + Array.from(active.attributes).filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}="${a.value}"]`).join("") : ".dialogue";
}
function restoreFocus(root2, selector, changed = false) {
  const eligible = (q) => Array.from(root2.querySelectorAll(q)).find((e) => !e.matches(":disabled") && e.getClientRects().length > 0);
  const target = (!changed && selector ? eligible(selector) : void 0) || eligible(changed ? ".app-title,.bonus-title,.real-title,.dialogue" : ".app-title,.bonus-title,.panel-bottom .primary:not(:disabled),.dialogue");
  target?.focus({ preventScroll: true });
}
document.addEventListener("error", (e) => {
  const i = e.target;
  const m = i.tagName === "IMG" && !i.dataset.fb && i.src.match(/creatures\/(warm|cool)-(pointy|round)-(\d)\.webp/);
  if (!m) return;
  i.dataset.fb = "1";
  const id = Object.keys(creatures).find((k) => creatures[k].color === m[1] && creatures[k].ears === m[2] && creatures[k].spots === +m[3]);
  if (id) i.src = fallbackImage(id);
}, true);
const app = document.querySelector("#app");
if (new URLSearchParams(location.search).has("facilitator")) facilitator(app);
else startLesson();
function startLesson() {
  app.innerHTML = '<section aria-label="Sanctuary illustration"><div id="stage"></div></section><div id="overlay"></div><div id="announcer" role="status" aria-live="polite" aria-atomic="true"></div>';
  const overlay = document.querySelector("#overlay"), stage = document.querySelector("#stage"), announcer = document.querySelector("#announcer");
  let loaded;
  try {
    loaded = restore(localStorage.getItem(KEY));
  } catch {
    loaded = { state: initial(), history: [] };
  }
  let state = loaded.state, history = loaded.history, selected = loaded.state.selected || null, dropFeedback = "", busy = false, runToken = 0, textTimer = 0;
  let cleanupCelebration = () => {
  }, celebratedStep = 0;
  const tracking = track(() => state), analytics = learn(() => state, history.length > 0, { lessonId: "how-ai-learns", stepCount: 12, build: "0095016e73ff" });
  bindOptions(overlay);
  let reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    reduced = localStorage.getItem("ml-reduce-motion") === "true" || reduced;
  } catch {
  }
  const world = new Stage(stage);
  world.reduced = reduced;
  world.onHome = (home) => place(home);
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: 3, actions: history }));
    } catch {
      announcer.textContent = "Progress could not be saved on this device. You can still finish the lesson.";
    }
  }
  const resetDrag = teachingDrag(overlay, (id, home) => {
    selected = id;
    return place(home);
  }, () => reduced, (id) => {
    dropFeedback = "";
    const action2 = { type: "select", id };
    state = transition(state, action2);
    selected = state.selected || null;
    history.push(action2);
    save();
    overlay.querySelector(".feedback")?.remove();
  });
  function paint(focus = false, _animateText = false, scene = true) {
    const prior = rememberFocus(overlay);
    resetDrag();
    window.clearInterval(textTimer);
    document.body.classList.toggle("reduced", reduced);
    render(overlay, state, selected, reduced, busy, dropFeedback);
    if (world) {
      world.reduced = reduced;
      if (scene) void world.update(state);
    }
    if (celebratedStep !== state.step) {
      cleanupCelebration();
      celebratedStep = state.step;
      if ([8, 12].includes(state.step)) cleanupCelebration = celebrate(overlay.querySelector("main"), world.quiet, state.step === 8);
    }
    if (reduced) cleanupCelebration();
    restoreFocus(overlay, focus ? void 0 : prior, focus);
    if (focus) window.scrollTo({ top: 0, behavior: "instant" });
    const revealFeedback = () => {
      const footer = overlay.querySelector(".lesson-panel>.panel-bottom"), feedback2 = overlay.querySelector(".feedback");
      const dock = footer?.getBoundingClientRect().height || 0;
      document.documentElement.style.setProperty("--dock-height", `${dock}px`);
      if (feedback2) {
        const bubble = overlay.querySelector(".keeper-bubble"), tail = state.step === 9 ? overlay.querySelector(".email-choices") : feedback2, edge = Math.min(innerHeight, footer && getComputedStyle(footer).position === "fixed" ? footer.getBoundingClientRect().top : innerHeight), top = overlay.querySelector(".topbar").getBoundingClientRect().bottom + 12;
        const box = feedback2.getBoundingClientRect(), end = Math.max(box.bottom, tail?.getBoundingClientRect().bottom || 0), start = bubble?.getBoundingClientRect().top ?? box.top;
        let shift = end > edge - 12 ? end - edge + 12 : box.top < top ? box.top - top : 0;
        if (end - start <= edge - top - 12) shift = Math.max(0, Math.min(shift, start - top));
        if (shift) window.scrollBy({ top: shift, behavior: "instant" });
        const b = bubble?.getBoundingClientRect();
        if (b && b.top < top && b.bottom > top) window.scrollBy({ top: b.bottom - top + 12, behavior: "instant" });
      }
    };
    revealFeedback();
    requestAnimationFrame(revealFeedback);
  }
  function act(action2) {
    if (busy) return;
    dropFeedback = "";
    const oldStep = state.step, oldApp = state.appOpen;
    const next = transition(state, action2);
    history.push(action2);
    selected = next.selected || null;
    tracking?.action(state, next, action2);
    analytics?.action(state, next, action2);
    const running = action2.type === "run" && next.result && !state.result && !state.solved.includes(state.step);
    if (running && !reduced && !world.quiet) {
      busy = true;
      paint(false, false, false);
      const token = ++runToken;
      void world.run(next).then(() => {
        if (token !== runToken) return;
        busy = false;
        state = next;
        save();
        paint(false, false, false);
        announcer.textContent = state.feedback;
        overlay.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
      });
      return;
    }
    state = next;
    tracking?.enter();
    save();
    paint(oldStep !== state.step, oldStep !== state.step);
    if (running) stage.dataset.sorting = "done";
    announcer.textContent = state.feedback;
    if (state.step === 12 && ["bonus", "bonus-close", "bonus-next", "bonus-predict", "back"].includes(action2.type)) {
      overlay.querySelector(state.bonusOpen ? state.bonusReview ? ".bonus-response" : ".bonus-title" : '[data-action="bonus"]')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (oldApp !== state.appOpen) {
      const target = overlay.querySelector(state.appOpen ? ".app-title" : `[data-app-open="${oldApp}"]`);
      target?.focus({ preventScroll: true });
      if (state.appOpen) window.scrollTo({ top: 0, behavior: "instant" });
      else target?.scrollIntoView({ block: "center", behavior: "instant" });
      return;
    }
    if (action2.type === "grandma-start") {
      overlay.querySelector(".dialogue")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (oldStep === state.step && action2.type !== "back") {
      const focus = overlay.querySelector(!state.storySeen ? '[data-action="story-next"]' : state.solved.includes(state.step) ? '[data-action="next"]' : action2.type === "clue" ? `[data-clue="${action2.clue}"]` : action2.type === "repair" ? `[data-creature="${action2.id}"]` : "[data-creature]");
      focus?.focus({ preventScroll: true });
    }
  }
  function place(home) {
    if (!selected || busy || state.solved.includes(state.step)) return false;
    const id = selected;
    if (state.step === 2) act({ type: "place", id, home });
    else if (state.step === 6) {
      if (home !== (creatures[id].ears === "pointy" ? "Sparkit" : "Mallow")) {
        act({ type: "place", id, home });
        overlay.querySelector(`[data-creature="${id}"]`)?.focus({ preventScroll: true });
        return false;
      }
      act({ type: "pick", target: "repair", value: id });
      act({ type: "repair", id });
    }
    return state.training.includes(id);
  }
  overlay.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.creature) {
      act({ type: "select", id: b.dataset.creature });
      overlay.querySelector(`[data-creature="${selected}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.pick) {
      act({ type: "pick", target: b.dataset.pick, value: b.dataset.value });
      overlay.querySelector(`[data-pick="${b.dataset.pick}"][data-value="${b.dataset.value}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.appOpen) {
      act({ type: "app-open", card: b.dataset.appOpen });
      return;
    }
    if (b.dataset.real) {
      act({ type: b.dataset.real, value: b.dataset.value });
      const target = overlay.querySelector(`[data-real="${b.dataset.real}"][data-value="${b.dataset.value}"]`) || overlay.querySelector("[data-real]");
      target?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.predict) {
      act({ type: "predict", home: b.dataset.predict });
      overlay.querySelector(`[data-predict="${b.dataset.predict}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.bonusPredict) {
      act({ type: "bonus-predict", home: b.dataset.bonusPredict });
      return;
    }
    if (b.dataset.appAnswer) {
      act({ type: "app-answer", value: b.dataset.appAnswer });
      overlay.querySelector(`[data-app-answer="${b.dataset.appAnswer}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.home) {
      place(b.dataset.home);
      return;
    }
    if (b.dataset.clue) {
      act({ type: "clue", clue: b.dataset.clue });
      return;
    }
    if (b.dataset.repair) {
      act({ type: "repair", id: b.dataset.repair });
      return;
    }
    const action2 = b.dataset.action;
    if (action2 === "close") {
      setOptions(overlay, false);
      overlay.querySelector(".exit-dialog")?.showModal();
      return;
    }
    if (action2 === "resume") {
      overlay.querySelector(".exit-dialog")?.close();
      return;
    }
    if (action2 === "print") {
      window.print();
      return;
    }
    if (action2 === "restart") {
      tracking?.restart();
      analytics?.restart();
      runToken++;
      world.cancel();
      busy = false;
      dropFeedback = "";
      state = initial();
      history = [];
      selected = null;
      tracking?.enter();
      save();
      paint(true, true);
      return;
    }
    if (action2 && ["next", "back", "run", "mail", "story-next", "story-skip", "test-next", "bonus", "bonus-close", "bonus-next", "grandma-start", "app-close"].includes(action2)) act({ type: action2 });
  });
  overlay.addEventListener("change", (e) => {
    if (e.target.id === "motion") {
      reduced = e.target.checked;
      if (reduced) cleanupCelebration();
      if (world) world.reduced = reduced;
      document.body.classList.toggle("reduced", reduced);
      clearInterval(textTimer);
      const p = overlay.querySelector(".dialogue");
      if (p?.dataset.full) p.textContent = p.dataset.full;
      try {
        localStorage.setItem("ml-reduce-motion", String(reduced));
      } catch {
      }
    }
  });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
    reduced = e.matches;
    if (world) world.reduced = reduced;
    paint(false, false, false);
  });
  matchMedia("(max-width:800px)").addEventListener("change", () => paint(false, false, false));
  paint(false, true);
}
