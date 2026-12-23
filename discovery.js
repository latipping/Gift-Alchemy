let sortExpanded = false;
let combinationsExpanded = false;

function currentDeck() {
  return S.decks.find((item) => item.id === deck) ?? S.decks[0];
}

function occasionAppliesToPerson(plan, personId) {
  const birthday = /^birthday:\d{4}:([A-Za-z0-9_-]+)$/.exec(
    plan.calendarKey || plan.id,
  );
  if (birthday) return birthday[1] === personId;
  if (/\bbirthday\b/i.test(plan.name))
    return Boolean(personId && plan.recipients?.includes(personId));
  return true;
}

function restoreDiscovery(reprioritise = false) {
  const selection = S.discovery.selection;
  person = [...S.people, ...S.groups].some(
    (item) => item.id === selection.person,
  )
    ? selection.person
    : "";
  const plan = S.occasions.find((item) => item.id === selection.occasion);
  occasion = plan && occasionAppliesToPerson(plan, person) ? plan.id : "";
  deck =
    S.decks.find((item) => item.id === selection.deck)?.id ?? S.decks[0].id;
  mode = ["quick", "smart", "full"].includes(selection.mode)
    ? selection.mode
    : "quick";
  scope = selection.scope === "occasion" && occasion ? "occasion" : "profile";
  ideas = [];
  const session = target() && sortingSession();
  if (session) {
    if (reprioritise && mode === "smart") session.needsPriority = true;
    refreshSort(session);
  }
}

function chooseDiscovery(key, value) {
  if (key === "occasion") {
    const plan =
      S.occasions.find((item) => item.id === value) ?? automaticOccasion(value);
    value =
      plan && occasionAppliesToPerson(plan, person)
        ? resolveOccasion(value)
        : "";
  }
  selectDiscovery({ person, occasion, deck, mode, scope, [key]: value });
  save();
  if (page === "Discover") render();
  else go("Discover");
}

function selectDiscovery(selection) {
  if (selection.person !== person || selection.occasion !== occasion) {
    giverConstraints = "";
    shareNotes = false;
    requestNumber++;
  }
  S.discovery.selection = selection;
  restoreDiscovery(true);
}

function openProgressDeck(id, deckId, nextMode, review) {
  const fromDiscover = page === "Discover" && id === person;
  selectDiscovery({
    person: id,
    deck: deckId,
    mode: nextMode,
    scope: fromDiscover ? scope : "profile",
    occasion: fromDiscover ? occasion : "",
  });
  if (page !== "Discover") combinationsExpanded = false;
  page = "Discover";
  startSort(review);
  if (fromDiscover) $("sortPanel").focus();
  else window.scrollTo(0, 0);
}

function ratings(write = false) {
  const profile = target();
  if (!profile) return {};
  if (scope === "occasion" && occasion) {
    if (!write) return profile.overrides?.[occasion] ?? {};
    profile.overrides ??= {};
    return (profile.overrides[occasion] ??= {});
  }
  if (!write) return profile.ratings ?? {};
  return (profile.ratings ??= {});
}

function cardDetails(write = false) {
  const profile = target();
  if (scope === "occasion" && occasion) {
    if (!write) return profile.occasionDetails?.[occasion] ?? {};
    profile.occasionDetails ??= {};
    return (profile.occasionDetails[occasion] ??= {});
  }
  if (!write) return profile.details ?? {};
  return (profile.details ??= {});
}

function sessionKey() {
  return JSON.stringify([
    person,
    scope === "occasion" ? occasion : "",
    currentDeck().id,
    mode,
  ]);
}

function sortingSession() {
  return S.discovery.sessions[sessionKey()];
}

function currentCard() {
  const session = sortingSession();
  return currentDeck().cards.find(
    (card) => card.id === session?.ids[session.pos] && cardApplies(card),
  );
}

function cardApplies(card, recipient = target()) {
  return (
    !card.owner ||
    card.owner === recipient?.id ||
    recipient?.members?.includes(card.owner)
  );
}

function applicableDeckCards(deck, recipient) {
  return deck.cards.filter((card) => cardApplies(card, recipient));
}

function quickDeckCards(cards) {
  const ids = new Set(cards.map((card) => card.id));
  return cards.filter((card) => !ids.has(card.parent));
}

function eligibleCards() {
  const cards = applicableDeckCards(currentDeck(), target());
  return mode === "quick" ? quickDeckCards(cards) : cards;
}

function deckProgress(deck, profile, answers = profile.ratings) {
  const cards = applicableDeckCards(deck, profile);
  const quick = quickDeckCards(cards);
  const answered = (card) => Boolean(answers?.[card.id]);
  const reviewed = cards.filter(answered).length;
  const quickReviewed = quick.filter(answered).length;
  return {
    deck,
    reviewed,
    total: cards.length,
    quickReviewed,
    quickTotal: quick.length,
    quickDone: quick.length > 0 && quickReviewed === quick.length,
    complete: cards.length > 0 && reviewed === cards.length,
  };
}

function interestWords(text) {
  return (text.toLowerCase().match(/[a-z]{4,}/g) ?? [])
    .filter(
      (word) =>
        ![
          "about",
          "activities",
          "activity",
          "gifts",
          "ideas",
          "other",
          "with",
          "their",
          "hobbies",
          "something",
        ].includes(word),
    )
    .map((word) => word.replace(/(?:ing|s)$/, ""));
}

function prioritiseNext(session, cards, answers) {
  if (mode !== "smart" || !cards.length) return;
  const inherited = { ...target().ratings, ...answers };
  const words = new Set(
    S.decks
      .find((d) => d.id === "d0")
      ?.cards.filter(
        (card) =>
          cardApplies(card) && ["yes", "maybe"].includes(inherited[card.id]),
      )
      .flatMap((card) => interestWords(card.text)) ?? [],
  );
  const byId = new Map(cards.map((card) => [card.id, card]));
  const score = (card) => {
    const parent = inherited[card.parent];
    if (["yes", "maybe", "A", "B", "both"].includes(parent)) return 3;
    if (["no", "exclude"].includes(parent)) return -1;
    if (
      interestWords(card.text + " " + (card.alt ?? "")).some((word) =>
        words.has(word),
      )
    )
      return 2;
    return card.parent ? 0 : 1;
  };
  const tail = session.ids.slice(session.pos);
  tail.sort((a, b) => score(byId.get(b)) - score(byId.get(a)));
  session.ids.splice(session.pos, tail.length, ...tail);
}

function refreshSort(session) {
  const cards = eligibleCards();
  const ids = new Set(cards.map((card) => card.id));
  const answers = ratings();
  const seen = new Set(session.ids.slice(0, session.pos));
  const wasNext = session.ids[session.pos];
  const pending = session.ids
    .slice(session.pos)
    .filter((id) => ids.has(id) && (session.review || !answers[id]));
  const queued = new Set(pending);
  for (const card of cards) {
    if (
      !seen.has(card.id) &&
      !queued.has(card.id) &&
      (session.review || !answers[card.id])
    )
      pending.push(card.id);
  }
  session.ids.splice(session.pos, session.ids.length - session.pos, ...pending);
  if (session.ids[session.pos] !== wasNext || session.needsPriority) {
    prioritiseNext(session, cards, answers);
    delete session.needsPriority;
  }
}

function startSort(redo = false) {
  if (!target()) return;
  sortExpanded = true;
  const existing = sortingSession();
  const session =
    redo || !existing
      ? { ids: [], pos: 0, history: [], review: redo }
      : existing;
  if (session.pos === session.ids.length && !redo && session.review) {
    session.review = false;
  }
  if (session.review === undefined) session.review = false;
  refreshSort(session);
  S.discovery.sessions[sessionKey()] = session;
  save();
  render();
}

function rate(value, fromSwipe = false) {
  const card = currentCard();
  const session = sortingSession();
  if (!card || !target()) return;
  const answers = ratings(true);
  session.history.push([session.pos, answers[card.id] ?? null]);
  answers[card.id] = value;
  session.pos++;
  session.needsPriority = true;
  refreshSort(session);
  const saved = save();
  renderSortFocus();
  if (saved && fromSwipe) showSwipeFeedback(value);
}

function undo() {
  const session = sortingSession();
  const entry = session?.history.pop();
  if (!entry) return;
  const [position, previous] = entry;
  session.pos = position;
  const id = session.ids[position];
  const answers = ratings(true);
  if (previous === null) delete answers[id];
  else answers[id] = previous;
  save();
  renderSortFocus();
}

function renderSortFocus() {
  const hadFocus = $("sortPanel")?.contains(document.activeElement);
  render();
  if (hadFocus)
    ($("sortCardHeading") ?? $("sortPanel"))?.focus({ preventScroll: true });
}

function detail() {
  const card = currentCard();
  if (!card) return;
  modal(
    "Card details",
    area(
      "Specific interests or observations",
      "detail",
      cardDetails()[card.id],
    ),
    () => {
      cardDetails(true)[card.id] = val("detail");
    },
  );
}

let swipeStart;
document.addEventListener("pointerdown", (event) => {
  const card = event.target.closest("#swipe");
  if (!event.isPrimary || event.button !== 0 || !card || currentCard()?.alt)
    return;
  swipeStart = {
    card,
    x: event.clientX,
    y: event.clientY,
    id: event.pointerId,
  };
  card.setPointerCapture(event.pointerId);
});

document.addEventListener("pointermove", (event) => {
  if (swipeStart?.id !== event.pointerId) return;
  const dx = event.clientX - swipeStart.x;
  if (Math.abs(dx) <= Math.abs(event.clientY - swipeStart.y)) return;
  swipeStart.card.classList.add("dragging");
  swipeStart.card.style.setProperty(
    "--swipe-offset",
    Math.max(-55, Math.min(55, dx)) + "px",
  );
});

function showSwipeFeedback(value) {
  const feedback = $("swipeFeedback");
  if (!feedback) return;
  feedback.classList.add(value === "yes" ? "swipe-yes" : "swipe-no");
  feedback.textContent = value === "yes" ? "✓ Yes" : "✕ No";
  setTimeout(() => {
    feedback.textContent = "";
  }, 700);
}

function finishSwipe(event) {
  if (swipeStart?.id !== event.pointerId) return;
  const { card, x, y } = swipeStart;
  swipeStart = null;
  card.classList.remove("dragging");
  card.style.removeProperty("--swipe-offset");
  const dx = event.clientX - x;
  if (
    event.type === "pointerup" &&
    card === $("swipe") &&
    Math.abs(dx) >= 65 &&
    Math.abs(dx) > Math.abs(event.clientY - y)
  ) {
    rate(dx > 0 ? "yes" : "no", true);
  }
}

document.addEventListener("pointerup", finishSwipe);
document.addEventListener("pointercancel", finishSwipe);
document.addEventListener("lostpointercapture", finishSwipe);

function sortingPanel() {
  const d = currentDeck();
  const c = currentCard();
  const session = sortingSession();
  const answers = ratings();
  const eligible = eligibleCards();
  const unreviewed = eligible.filter((card) => !answers[card.id]).length;
  const explanation = {
    quick: currentDeck().cards.some((card) => card.parent)
      ? "Start with broad choices. Intelligent and Full include the more specific cards."
      : "This deck has no parent cards yet. Add a parent when editing a card to shorten Quick mode.",
    smart:
      "All applicable cards, with related interests and ideas brought forward as you answer.",
    full: "All applicable cards in deck order.",
  }[mode];
  const previous =
    c &&
    (answers[c.id] ?? (scope === "occasion" ? target().ratings?.[c.id] : null));
  const labels = {
    yes: "Yes",
    maybe: "Maybe",
    no: "No",
    unknown: "Don’t know",
    A: c?.text,
    B: c?.alt,
    both: "Either / both",
    exclude: "Exclude",
  };
  return `<details class="panel" id="sortPanel" tabindex="-1" ${sortExpanded ? "open" : ""}><summary onclick="sortExpanded=!this.parentElement.open">Sort cards</summary>
    <p><strong>Deck</strong> · ${esc(d.name)}</p>
    <div class="discovery-fields">
    <label>Mode <select aria-label="Mode" onchange="chooseDiscovery('mode',this.value)">${opts(
      [
        ["quick", "Quick"],
        ["smart", "Intelligent"],
        ["full", "Full"],
      ],
      mode,
    )}</select></label>
    <label>Save choices to <select onchange="chooseDiscovery('scope',this.value)">${opts([["profile", "Permanent profile"], ...(occasion ? [["occasion", "This occasion"]] : [])], scope)}</select></label>
    </div>
    <p class="muted">${explanation}</p><p>${eligible.length} applicable · ${unreviewed} unanswered</p>
    <div class="row">${btn("Start / resume", "startSort()")}${btn("Review choices", "startSort(true)", "secondary")}</div>
    ${
      c
        ? `<p role="status">${session.pos + 1} of ${session.ids.length} · ${esc(d.name)}</p>
      <div class="swipe" id="swipe" style="--deck:${d.color}">
        <span class="swipe-feedback" id="swipeFeedback" role="status"></span>
        <h4 id="sortCardHeading" tabindex="-1">${esc(c.alt ? "Which would they prefer?" : c.text)}</h4>
        ${
          c.alt
            ? `${btn(esc(c.text), "rate('A')", "choice")}${btn("Either / both", "rate('both')", "secondary middle")}${btn(esc(c.alt), "rate('B')", "choice alt")}`
            : "<small>Swipe right for Yes or left for No</small>"
        }
        ${previous ? `<small>Previous choice · ${esc(labels[previous])}</small>` : ""}
        ${cardDetails()[c.id] ? `<small>${esc(cardDetails()[c.id])}</small>` : ""}
      </div>
        `
        : session
          ? '<p role="status">No cards left in this round. Use Review choices to revisit answers.</p><span class="swipe-feedback" id="swipeFeedback" role="status"></span>'
          : ""
    }
    ${
      c || session?.history.length
        ? `<div class="sort-actions">
      ${c && !c.alt ? `<div class="row">${btn("No", "rate('no')", "danger")}${btn("Maybe", "rate('maybe')", "secondary")}${btn("Yes", "rate('yes')")}</div>` : ""}
      ${c ? `<div class="row">${btn("Don’t know", "rate('unknown')", "secondary")}${btn("Note", "detail()", "secondary")}${btn("Exclude", "rate('exclude')", "danger")}</div>` : ""}
      ${session?.history.length ? `<div class="row">${btn("Undo last choice", "undo()", "secondary")}</div>` : ""}
    </div>`
        : ""
    }
  </details>`;
}

function combinationKey() {
  return JSON.stringify([person, occasion]);
}

function studio() {
  return (S.discovery.combinations[combinationKey()] ??= {
    cards: {},
    locks: {},
    enabled: {},
    approach: "all",
    explore: false,
  });
}

function cardChoice(d, card) {
  const t = target();
  const assessments = [
    t,
    ...(t?.members ?? []).map((id) => S.people.find((p) => p.id === id)),
  ]
    .filter(Boolean)
    .map(
      (profile) =>
        profile.overrides?.[occasion]?.[card.id] ?? profile.ratings?.[card.id],
    );
  if (assessments.includes("exclude")) return null;
  if (!studio().explore && assessments.includes("no")) return null;
  const votes = assessments.filter((value) =>
    ["yes", "A", "B", "both"].includes(value),
  );
  let weight = votes.length;
  if (studio().approach === "shared")
    weight = votes.length === assessments.length ? votes.length : 0;
  if (studio().approach === "complementary")
    weight = votes.length === 1 ? 2 : 0;
  if (studio().approach === "experience")
    weight =
      /experience|class|trip|workshop|together|tickets|meal|outing/i.test(
        card.text + " " + card.alt,
      )
        ? 3
        : 0;
  const text =
    card.alt &&
    votes.filter((vote) => vote === "B").length >
      votes.filter((vote) => vote === "A").length
      ? card.alt
      : card.text;
  return { id: card.id, text, weight };
}

function availableChoices(d) {
  return d.cards
    .filter((card) => cardApplies(card))
    .map((card) => cardChoice(d, card))
    .filter(Boolean);
}

function shuffle(id) {
  const state = studio();
  for (const d of S.decks) {
    if (
      (id && d.id !== id) ||
      state.locks[d.id] ||
      state.enabled[d.id] === false
    )
      continue;
    let choices = availableChoices(d);
    if (!state.explore && choices.some((card) => card.weight > 0))
      choices = choices.filter((card) => card.weight > 0);
    if (choices.length > 1)
      choices = choices.filter((card) => card.id !== state.cards[d.id]?.id);
    const card = choices[Math.floor(Math.random() * choices.length)];
    if (card) state.cards[d.id] = card;
    else delete state.cards[d.id];
  }
  save();
  render();
}

function activeCombination() {
  const state = studio();
  return Object.fromEntries(
    S.decks.flatMap((d) => {
      const card = state.cards[d.id];
      return card &&
        state.enabled[d.id] !== false &&
        availableChoices(d).some((choice) => choice.id === card.id)
        ? [[d.id, { id: card.id, text: card.text }]]
        : [];
    }),
  );
}

function configureStudio(key, value, id) {
  const state = studio();
  if (id) state[key][id] = value;
  else state[key] = value;
  save();
  render();
}

function pickCard(id) {
  const d = S.decks.find((item) => item.id === id);
  const state = studio();
  const options = availableChoices(d).flatMap((choice) => {
    const card = d.cards.find((item) => item.id === choice.id);
    return [
      [card.id + ":A", card.text],
      ...(card.alt ? [[card.id + ":B", card.alt]] : []),
    ];
  });
  const current = state.cards[id];
  const currentOption = current
    ? options.find(
        ([key, label]) =>
          key.startsWith(current.id + ":") && label === current.text,
      )?.[0]
    : "";
  modal(
    esc(d.name),
    `<label for="combinationCard">Inspiration card</label>${select("combinationCard", [["", "No card"], ...options], currentOption)}`,
    () => {
      const choice = options.find(([key]) => key === val("combinationCard"));
      if (choice)
        state.cards[id] = { id: choice[0].split(":")[0], text: choice[1] };
      else delete state.cards[id];
    },
  );
}

function saveCombination() {
  const cards = activeCombination();
  if (!Object.keys(cards).length) return;
  modal(
    "Save combination",
    field(
      "Name",
      "combinationName",
      Object.values(cards)
        .map((card) => card.text)
        .join(" · "),
    ),
    () => {
      if (!val("combinationName").trim()) return false;
      S.discovery.saved.push({
        person,
        occasion,
        name: val("combinationName").trim(),
        cards,
      });
    },
  );
}

function loadCombination(index) {
  studio().cards = structuredClone(S.discovery.saved[index].cards);
  studio().enabled = {};
  studio().locks = {};
  save();
  render();
}

function brainstormPanel() {
  const state = studio();
  const cards = activeCombination();
  const saved = S.discovery.saved
    .map((entry, index) => ({ ...entry, index }))
    .filter((entry) => entry.person === person && entry.occasion === occasion);
  return `<details class="panel combination-panel" id="creativeCombinations" ${combinationsExpanded ? "open" : ""}><summary onclick="combinationsExpanded=!this.parentElement.open">Creative combinations</summary>
    <div class="row">${btn("Shuffle all", "shuffle()")}${btn("Save combination", "saveCombination()", "secondary")}</div>
    <div class="combination-grid">${S.decks
      .map(
        (
          d,
        ) => `<article class="combination-card" style="--combination-colour:${d.color}">
        <label class="inline-check combination-deck"><input type="checkbox"
          ${state.enabled[d.id] !== false ? "checked" : ""}
          onchange="configureStudio('enabled',this.checked,'${d.id}')"> ${esc(d.name)}</label>
        ${
          state.enabled[d.id] === false
            ? ""
            : `
          <button class="combination-choice" aria-label="${esc("Choose " + d.name + ": " + (cards[d.id]?.text ?? "No card drawn"))}"
            onclick="pickCard('${d.id}')">${esc(cards[d.id]?.text ?? "Choose a card")}</button>
          <div class="combination-actions">
            ${btn(state.locks[d.id] ? "Unlock" : "Lock", `configureStudio('locks',${!state.locks[d.id]},'${d.id}')`, "secondary")}
            ${btn("Shuffle", `shuffle('${d.id}')`, "secondary")}
          </div>`
        }
      </article>`,
      )
      .join("")}</div>
    ${
      target()?.members
        ? `<label>Group approach <select onchange="configureStudio('approach',this.value)">${opts(
            [
              ["all", "Explore all approaches"],
              ["shared", "Shared interests"],
              ["complementary", "Complementary interests"],
              ["experience", "Shared experiences"],
            ],
            state.approach,
          )}</select></label>`
        : ""
    }
    <label class="inline-check"><input type="checkbox" ${state.explore ? "checked" : ""} onchange="configureStudio('explore',this.checked)"> Explore outside their usual preferences</label>
    ${saved.map((entry) => `<p>${esc(entry.name)} ${btn("Load", `loadCombination(${entry.index})`, "secondary")}</p>`).join("")}
    <div class="row">${btn("Save my idea", "editGift(null,manualIdea())")}${btn("Scan barcode", "recordPurchase(occasion, '', { recipients: target()?.members ?? [person].filter(Boolean) })", "secondary")}</div></details>`;
}

function manualIdea() {
  const description = Object.values(activeCombination())
    .map((card) => card.text)
    .join(" · ");
  return description ? { description } : undefined;
}

function discover() {
  return `<h2>Discover</h2>
    <div class="discovery-fields">
    <label>Person or group <select onchange="chooseDiscovery('person',this.value)">${opts(
      [
        ["", "Anyone"],
        ...alphabetical([...S.people, ...S.groups]).map((profile) => [
          profile.id,
          profile.name,
        ]),
      ],
      person,
    )}</select></label>
    <label>Occasion <select aria-label="Occasion" onchange="chooseDiscovery('occasion',this.value)">${opts(
      occOpts(true, (plan) => occasionAppliesToPerson(plan, person)),
      occasion,
    )}</select></label>
    </div>
    ${target() ? profileDeckProgress(target(), ratings(), "discoverDeckProgress") : ""}
    <p class="discover-jump"><a href="#creativeCombinations" onclick="combinationsExpanded=true;$('creativeCombinations').open=true">Jump to creative combinations</a></p>
    ${target() ? sortingPanel() : "<p>Choose a person or group to sort cards.</p>"}
    ${brainstormPanel()}${aiPanel()}`;
}
