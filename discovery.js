function currentDeck() {
  return S.decks.find((item) => item.id === deck) ?? S.decks[0];
}

function restoreDiscovery() {
  const selection = S.discovery.selection;
  person = [...S.people, ...S.groups].some(
    (item) => item.id === selection.person,
  )
    ? selection.person
    : "";
  occasion = S.occasions.some((item) => item.id === selection.occasion)
    ? selection.occasion
    : "";
  deck =
    S.decks.find((item) => item.id === selection.deck)?.id ?? S.decks[0].id;
  mode = ["quick", "smart", "full"].includes(selection.mode)
    ? selection.mode
    : "quick";
  scope = selection.scope === "occasion" && occasion ? "occasion" : "profile";
  ideas = [];
}

function chooseDiscovery(key, value) {
  if (
    ["person", "occasion"].includes(key) &&
    value !== (key === "person" ? person : occasion)
  ) {
    giverConstraints = "";
    shareNotes = false;
    requestNumber++;
  }
  S.discovery.selection = { person, occasion, deck, mode, scope, [key]: value };
  restoreDiscovery();
  save();
  if (page === "Discover") render();
  else go("Discover");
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

function cardApplies(card) {
  return (
    !card.owner ||
    card.owner === person ||
    target()?.members?.includes(card.owner)
  );
}

function startSort(redo = false) {
  if (!target()) return;
  if (scope === "occasion" && !occasion) return;
  const existing = sortingSession();
  if (
    existing &&
    existing.pos < existing.ids.length &&
    !redo &&
    currentCard()
  ) {
    render();
    return;
  }
  const previous = ratings();
  const inherited = { ...target().ratings, ...previous };
  const cards = currentDeck().cards.filter(
    (card) => cardApplies(card) && (redo || !previous[card.id]),
  );
  const ordered =
    mode === "quick" ? cards.filter((card) => !card.parent) : cards;
  if (mode === "smart") {
    const priority = (card) => {
      if (!card.parent) return 1;
      if (["yes", "maybe"].includes(inherited[card.parent])) return 0;
      return inherited[card.parent] === "no" ? 3 : 2;
    };
    ordered.sort((a, b) => priority(a) - priority(b));
  }
  S.discovery.sessions[sessionKey()] = {
    ids: ordered.map((card) => card.id),
    pos: 0,
    history: [],
  };
  save();
  render();
}

function rate(value) {
  const card = currentCard();
  const session = sortingSession();
  if (!card || !target()) return;
  const answers = ratings(true);
  session.history.push([session.pos, answers[card.id] ?? null]);
  answers[card.id] = value;
  do {
    session.pos++;
  } while (session.pos < session.ids.length && !currentCard());
  save();
  renderSortFocus();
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

function finishSwipe(event) {
  if (swipeStart?.id !== event.pointerId) return;
  const { card, x, y } = swipeStart;
  swipeStart = null;
  card.classList.remove("dragging");
  card.style.removeProperty("--swipe-offset");
  const dx = event.clientX - x;
  if (
    event.type === "pointerup" &&
    Math.abs(dx) >= 65 &&
    Math.abs(dx) > Math.abs(event.clientY - y)
  ) {
    rate(dx > 0 ? "yes" : "no");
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
  return `<section class="panel" id="sortPanel" tabindex="-1"><h3>Sort cards</h3>
    <div class="discovery-fields">
    <label>Deck <select aria-label="Deck" onchange="chooseDiscovery('deck',this.value)">${opts(
      S.decks.map((item) => [item.id, item.name]),
      d.id,
    )}</select></label>
    <label>Mode <select onchange="chooseDiscovery('mode',this.value)">${opts(
      [
        ["quick", "Quick"],
        ["smart", "Intelligent"],
        ["full", "Full"],
      ],
      mode,
    )}</select></label>
    <label>Save choices to <select onchange="chooseDiscovery('scope',this.value)">${opts([["profile", "Permanent profile"], ...(occasion ? [["occasion", "This occasion"]] : [])], scope)}</select></label>
    </div>
    <div class="row">${btn("Start / resume", "startSort()")}${btn("Review choices", "startSort(true)", "secondary")}</div>
    ${
      c
        ? `<p role="status">${session.pos + 1} of ${session.ids.length} · ${esc(d.name)}</p>
      <div class="swipe" id="swipe" style="--deck:${d.color}">
        <h4 id="sortCardHeading" tabindex="-1">${esc(c.alt ? "Which would they prefer?" : c.text)}</h4>
        ${
          c.alt
            ? `${btn(esc(c.text), "rate('A')", "choice")}${btn("Either / both", "rate('both')", "secondary middle")}${btn(esc(c.alt), "rate('B')", "choice alt")}`
            : "<small>Swipe right for Yes or left for No</small>"
        }
        ${previous ? `<small>Previous choice · ${esc(labels[previous])}</small>` : ""}
        ${cardDetails()[c.id] ? `<small>${esc(cardDetails()[c.id])}</small>` : ""}
      </div>
      ${c.alt ? "" : `<div class="row sort-actions">${btn("No", "rate('no')", "danger")}${btn("Maybe", "rate('maybe')", "secondary")}${btn("Yes", "rate('yes')")}</div>`}
      <div class="row sort-actions">${btn("Don’t know", "rate('unknown')", "secondary")}${btn("Note", "detail()", "secondary")}${btn("Exclude", "rate('exclude')", "danger")}</div>`
        : session
          ? '<p role="status">Round complete.</p>'
          : ""
    }
    ${session?.history.length ? `<div class="sort-actions">${btn("Undo last choice", "undo()", "secondary")}</div>` : ""}
  </section>`;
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
    .filter(cardApplies)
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
  return panel(`<h3>Creative combinations</h3>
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
    <div class="row">${btn("Shuffle all", "shuffle()")}${btn("Save combination", "saveCombination()", "secondary")}</div>
    <div class="combination-grid">${S.decks
      .map(
        (d) => `<div class="tile" style="background:${d.color}">
      <label class="inline-check"><input type="checkbox" ${state.enabled[d.id] !== false ? "checked" : ""} onchange="configureStudio('enabled',this.checked,'${d.id}')"> ${esc(d.name)}</label>
      ${
        state.enabled[d.id] === false
          ? ""
          : `<p>${esc(cards[d.id]?.text ?? "No card drawn")}</p><div class="row">
        ${btn(state.locks[d.id] ? "Unlock" : "Lock", `configureStudio('locks',${!state.locks[d.id]},'${d.id}')`, "secondary")}
        ${btn("Shuffle", `shuffle('${d.id}')`, "secondary")}
        ${btn("Choose", `pickCard('${d.id}')`, "secondary")}
      </div>`
      }
    </div>`,
      )
      .join("")}</div>
    ${saved.map((entry) => `<p>${esc(entry.name)} ${btn("Load", `loadCombination(${entry.index})`, "secondary")}</p>`).join("")}
    ${btn("Save my idea", "editRecord(false,null,manualIdea())")}`);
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
        ...[...S.people, ...S.groups].map((profile) => [
          profile.id,
          profile.name,
        ]),
      ],
      person,
    )}</select></label>
    <label>Occasion <select onchange="chooseDiscovery('occasion',this.value)">${opts(occOpts(), occasion)}</select></label>
    </div>
    ${target() ? sortingPanel() : "<p>Choose a person or group to sort cards.</p>"}
    ${brainstormPanel()}${aiPanel()}`;
}
