const $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  uid = () =>
    crypto.randomUUID?.() ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);

let S,
  storageError = "";
try {
  S = loadState();
} catch (error) {
  S = migrateState(emptyState());
  storageError = error.message;
}
let page = "Home",
  person = "",
  occasion = "",
  deck = "d0",
  mode = "quick",
  scope = "profile";
let ideas = [];

function save() {
  if (storageError) {
    alert(
      "Existing data could not be loaded. Export the original data from Settings before replacing it.",
    );
    return false;
  }
  try {
    writeState(S);
    return true;
  } catch {
    alert(
      "Storage is full or unavailable. Export a backup before closing Gift Alchemy.",
    );
    return false;
  }
}
function go(p) {
  if (p === "Occasion plan") expandedOccasionStages.clear();
  if (p === "Discover" && page !== p) {
    sortExpanded = false;
    combinationsExpanded = false;
  }
  page = p;
  render();
  window.scrollTo(0, 0);
  if (p === "Print preview") refreshPrintPreview();
  if (p === "Settings" && !modelLoadState && savedAIKey()) loadModels();
}
const nameOrder = new Intl.Collator("en-GB", {
  sensitivity: "base",
  numeric: true,
});

function alphabetical(people) {
  return [...people].sort((a, b) => nameOrder.compare(a.name, b.name));
}

function personName(id) {
  return S.people.find((p) => p.id === id)?.name || "Unknown";
}
function recipients(ids) {
  return (ids || []).map(personName).sort(nameOrder.compare).join(" & ");
}
function money(x) {
  return "£" + Number(x || 0).toFixed(2);
}
function opts(a, v) {
  return a
    .map(
      ([id, n]) =>
        `<option value="${esc(id)}" ${id === v ? "selected" : ""}>${esc(n)}</option>`,
    )
    .join("");
}
function select(id, a, v) {
  return `<select id="${id}">${opts(a, v)}</select>`;
}
function field(n, id, v = "", type = "text") {
  return `<label for="${id}">${n}</label><input id="${id}" type="${type}" value="${esc(v)}">`;
}
function area(n, id, v = "") {
  return `<label for="${id}">${n}</label><textarea id="${id}">${esc(v)}</textarea>`;
}
function val(id) {
  return $(id)?.value || "";
}
function btn(t, fn, cls = "") {
  return `<button class="${cls}" onclick="${fn}">${t}</button>`;
}
function panel(x, extraClass = "") {
  return `<div class="panel ${extraClass}">${x}</div>`;
}
function modal(
  title,
  html,
  fn,
  action = "Save",
  afterSave = render,
  saveChanges = true,
) {
  $("modal").innerHTML =
    `<h2 id="modal-title">${title}</h2>${html}<div class="row dialog-actions">${btn("Cancel", "$('modal').close()", "secondary")}<button id="confirm">${action}</button></div>`;
  $("confirm").onclick = () => {
    const result = fn();
    if (result === false || (saveChanges && !save())) return;
    $("modal").close();
    afterSave(result);
  };
  $("modal").showModal();
}
function checks(ids = []) {
  return (
    alphabetical(S.people)
      .map(
        (p) =>
          `<label class="inline-check recipient-check"><input type="checkbox" name="recipient" value="${esc(p.id)}" ${ids.includes(p.id) ? "checked" : ""}> ${esc(p.name)}</label>`,
      )
      .join("") || "Add people first."
  );
}
function selected() {
  return [...document.querySelectorAll("input[name=recipient]:checked")].map(
    (x) => x.value,
  );
}
const profileOccasionLabels = {
  birthday: "Birthday",
  anniversary: "Anniversary",
};

function annualOccasion(source, year) {
  if (
    !source?.recurring ||
    !source.date ||
    year < Number(source.date.slice(0, 4))
  )
    return;
  return {
    id: `annual:${year}:${source.id}`,
    templateId: source.id,
    year,
    name: source.name,
    date: annualDate(source.date, year),
    recipients: source.recipients ?? [],
  };
}

function isArchivedOccasion(plan, today) {
  if (!plan.date) return false;
  const [year, month, day] = plan.date.split("-").map(Number);
  const endOfNextMonth = new Date(year, month + 1, 0).getDate();
  const archiveDate = new Date(year, month, Math.min(day, endOfNextMonth));
  return localCalendarDate(archiveDate) <= today;
}

function automaticOccasion(key) {
  const annual = /^annual:(\d{4}):([A-Za-z0-9_-]+)$/.exec(key);
  if (annual)
    return annualOccasion(
      S.occasions.find((plan) => plan.id === annual[2]),
      Number(annual[1]),
    );
  const christmas = /^christmas:(\d{4})$/.exec(key);
  if (christmas) {
    const year = Number(christmas[1]);
    return {
      id: key,
      name: `Christmas ${year}`,
      date: `${year}-12-25`,
      recipients: [],
      year,
    };
  }
  const event = /^(birthday|anniversary):(\d{4}):([A-Za-z0-9_-]+)$/.exec(key);
  if (!event) return;
  const [, field, yearText, id] = event;
  const profile = S.people.find((person) => person.id === id);
  if (!profile?.[field]) return;
  const year = Number(yearText);
  return {
    id: key,
    name: `${profile.name} · ${profileOccasionLabels[field]}`,
    date: annualDate(profile[field], year),
    recipients: [id],
    field,
    year,
  };
}

function occasionRefersToAutomaticEvent(plan, event) {
  if (event.templateId) {
    return (
      plan.id === event.templateId ||
      plan.calendarKey ===
        `annual:${plan.date?.slice(0, 4)}:${event.templateId}`
    );
  }
  return event.field
    ? plan.recipients?.includes(event.recipients[0]) &&
        new RegExp(`\\b${event.field}\\b`, "i").test(plan.name)
    : /^Christmas(?: day)?(?: \d{4})?$/i.test(String(plan.name).trim());
}

function existingAutomaticPlan(event) {
  return S.occasions.find(
    (plan) =>
      plan.calendarKey === event.id ||
      (plan.date === event.date && occasionRefersToAutomaticEvent(plan, event)),
  );
}

function resolveOccasion(value) {
  const event = automaticOccasion(value);
  if (!event) return value;
  const existing = existingAutomaticPlan(event);
  if (existing) return existing.id;
  const previous = S.occasions
    .filter(
      (plan) =>
        plan.date &&
        plan.date < event.date &&
        occasionRefersToAutomaticEvent(plan, event),
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const plan = {
    id: uid(),
    calendarKey: event.id,
    name: event.name,
    date: event.date,
    recipients: [...(previous?.recipients ?? event.recipients)],
    recurring: false,
  };
  S.occasions.push(plan);
  return plan.id;
}

function automaticOccasions(year) {
  const builtIn = [
    automaticOccasion(`christmas:${year}`),
    ...S.people.flatMap((profile) =>
      Object.keys(profileOccasionLabels)
        .filter((field) => profile[field])
        .map((field) => automaticOccasion(`${field}:${year}:${profile.id}`)),
    ),
  ];
  const custom = S.occasions
    .filter(
      (plan) =>
        !builtIn.some((event) => occasionRefersToAutomaticEvent(plan, event)),
    )
    .map((plan) => annualOccasion(plan, year))
    .filter(Boolean);
  return [...builtIn, ...custom];
}

function localCalendarDate(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function upcomingAutomaticOccasions(now = new Date()) {
  const year = now.getFullYear();
  const today = localCalendarDate(now);
  const seen = new Set();
  return [...automaticOccasions(year), ...automaticOccasions(year + 1)].filter(
    (event) => {
      const series = event.id.replace(/:\d{4}(?=:|$)/, "");
      if (event.date < today || seen.has(series)) return false;
      seen.add(series);
      return !existingAutomaticPlan(event);
    },
  );
}

function occasionBacklog() {
  const now = new Date();
  const today = localCalendarDate(now);
  const archived = S.occasions.filter((plan) =>
    isArchivedOccasion(plan, today),
  );
  const upcoming = upcomingAutomaticOccasions(now)
    .filter((event) =>
      archived.some(
        (plan) =>
          occasionRefersToAutomaticEvent(plan, event) &&
          (!giftRecipientFilter ||
            event.recipients.includes(giftRecipientFilter) ||
            plan.recipients?.includes(giftRecipientFilter)),
      ),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!upcoming.length) return "";
  return `<details class="panel"><summary>Occasion backlog · ${upcoming.length}</summary>
    <div class="event-actions">${upcoming
      .map((event) =>
        btn(
          esc(event.name + " · " + displayProfileDate(event.date)),
          `openOccasion('${event.id}')`,
          "secondary event-row",
        ),
      )
      .join("")}</div></details>`;
}

function occOpts(includeAutomatic = true, includePlan = () => true) {
  const plans = [
    ...(includeAutomatic ? upcomingAutomaticOccasions() : []),
    ...S.occasions,
  ];
  return [
    ["", "No specific occasion"],
    ...plans
      .filter(includePlan)
      .sort(
        (a, b) =>
          (a.date || "9999").localeCompare(b.date || "9999") ||
          nameOrder.compare(a.name, b.name),
      )
      .map((o) => [
        o.id,
        o.name + (o.date ? " " + displayProfileDate(o.date) : ""),
      ]),
  ];
}
const navigationTabs = [
  [
    "Home",
    '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>',
  ],
  [
    "People",
    '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 4.2a3 3 0 0 1 0 5.6M17.5 14.2A4 4 0 0 1 21 18v2"/>',
  ],
  [
    "Discover",
    '<path d="M10 3c.7 4.6 3.4 7.3 8 8-4.6.7-7.3 3.4-8 8-.7-4.6-3.4-7.3-8-8 4.6-.7 7.3-3.4 8-8ZM19 16v5m-2.5-2.5h5"/>',
  ],
  [
    "Gifts",
    '<path d="M5 11v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M12 7v14M12 7H8.5a2.5 2.5 0 1 1 2.4-3.2L12 7Zm0 0h3.5a2.5 2.5 0 1 0-2.4-3.2L12 7Z"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  ],
  [
    "Greeting cards",
    '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    "Cards",
  ],
];

const navigationParents = {
  Profile: "People",
  "Deck progress": "People",
  Occasions: "Gifts",
  "Occasion plan": "Gifts",
  "Person gifts": "Gifts",
  "Yearly gifts": "Gifts",
};

function render() {
  $("nav").innerHTML = navigationTabs
    .map(([label, icon, caption = label]) => {
      const current =
        page === label
          ? "page"
          : navigationParents[page] === label
            ? "location"
            : "";
      return `<button type="button" ${caption !== label ? `aria-label="${label}"` : ""} ${current ? `aria-current="${current}"` : ""} onclick="go('${label}')">
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icon}</svg>
        <span>${caption}</span>
      </button>`;
    })
    .join("");
  const main = $("main");
  main.innerHTML =
    (storageError
      ? panel(
          "<strong>Data could not be loaded.</strong> Download the original data in Settings. Saving is paused.",
        )
      : "") +
    (
      {
        Home: home,
        People: people,
        Profile: profilePage,
        "Deck progress": deckProgressPage,
        Discover: discover,
        Gifts: presentsPage,
        "Yearly gifts": yearlyGiftsPage,
        "Print preview": printPreview,
        "Greeting cards": greetingCardsPage,
        Calendar: calendar,
        "Event people": eventPeople,
        "Person gifts": eventPersonGifts,
        Occasions: occasionsPage,
        "Occasion plan": occasionPlan,
        Spending: spending,
        Settings: settings,
        Decks: decks,
      }[page] || home
    )();
  const title = main.querySelector("h2");
  $("screenTitle").textContent = title?.textContent ?? page;
  title?.remove();

  const actions = main.querySelector("[data-screen-actions]");
  $("screenActions").replaceChildren(...(actions?.children ?? []));
  actions?.remove();
}
function home() {
  const records = [...S.gifts, ...S.greetings];
  return `<h2>Your gifting space</h2><div class="grid">${[
    ["People", S.people.length, "#c8dcc4"],
    ["Gifts", S.gifts.length, "#cddfef"],
    ["Greeting cards", S.greetings.length, "#eecbd8"],
    ["Occasions", S.occasions.length, "#f5e8b6"],
    ["Calendar", "Dates", "#f5e8b6"],
    ["Spending", "GBP", "#e8e9e1"],
    ["Discover", "Inspire", "#dcd0eb"],
    ["Decks", "Cards", "#f2d4be"],
  ]
    .map(
      ([n, v, c]) =>
        `<button class="tile" style="--tile-colour:${c}" onclick="go('${n}')">
          <span class="tile-value">${v}</span><span>${n}</span></button>`,
    )
    .join("")}</div>
    <details class="panel">
      <summary>Forthcoming occasions</summary>
      <div class="event-actions">
        ${upcomingDates()
          .slice(0, 8)
          .map((row) => homeOccasionRow(row, records))
          .join("")}
        ${btn("Calendar", "go('Calendar')")}
      </div>
    </details>`;
}
function people() {
  return (
    `<h2>People & groups</h2><div class="row">${btn("+ Person", "editPerson()")}${btn("+ Group", "editGroup()", "secondary")}${btn("Deck progress", "go('Deck progress')", "secondary")}</div>` +
    alphabetical(S.people)
      .map((p) =>
        panel(
          `<h3>${esc(p.name)}</h3><small>${esc(p.relationship || "")} ${esc(displayProfileDate(p.birthday))}</small><p>${esc(p.notes || "")}</p><div class="row">${btn("Edit", `editPerson('${p.id}')`, "secondary")}${btn("Discover", `chooseDiscovery('person','${p.id}')`)}${btn("Profile", `showProfile('${p.id}')`, "secondary")}</div>`,
        ),
      )
      .join("") +
    alphabetical(S.groups)
      .map((g) =>
        panel(
          `<h3>${esc(g.name)}</h3>${esc(recipients(g.members))}<div class="row">${btn("Edit", `editGroup('${g.id}')`, "secondary")}${btn("Discover", `chooseDiscovery('person','${g.id}')`)}</div>`,
        ),
      )
      .join("")
  );
}
function editPerson(id) {
  let p = S.people.find((x) => x.id === id) || {
    id: uid(),
    ratings: {},
    details: {},
  };
  modal(
    "Person",
    field("Name", "name", p.name) +
      field("Relationship", "rel", p.relationship) +
      field(
        "Birthday (DD/MM or DD/MM/YYYY)",
        "birthday",
        displayProfileDate(p.birthday),
      ) +
      field(
        "Anniversary (DD/MM or DD/MM/YYYY)",
        "anniversary",
        displayProfileDate(p.anniversary),
      ) +
      field("Budget (£)", "budget", p.budget, "number") +
      field("Sizes / useful details", "sizes", p.sizes) +
      area("Address", "address", p.address) +
      contactAddressControls() +
      area("Observations, interests, inspiration and links", "notes", p.notes) +
      area("Things they want", "wants", p.wants) +
      area("Things they own or would avoid", "avoid", p.avoid) +
      field("Favourite shops and styles", "shops", p.shops) +
      (id
        ? `<div class="row">${btn("Export profile", `exportProfile('${id}')`, "secondary")}${btn("Delete person", `deletePerson('${id}')`, "danger")}</div>`
        : ""),
    () => {
      if (
        !val("name").trim() ||
        !validMonthDay(val("birthday")) ||
        !validMonthDay(val("anniversary"))
      )
        return false;
      Object.assign(p, {
        name: val("name").trim(),
        relationship: val("rel"),
        birthday: parseProfileDate(val("birthday")),
        anniversary: parseProfileDate(val("anniversary")),
        budget: val("budget"),
        sizes: val("sizes"),
        address: val("address"),
        notes: val("notes"),
        wants: val("wants"),
        avoid: val("avoid"),
        shops: val("shops"),
      });
      if (!id) S.people.push(p);
    },
  );
}
function editGroup(id) {
  let g = S.groups.find((x) => x.id === id) || {
    id: uid(),
    members: [],
    ratings: {},
    details: {},
  };
  modal("Group", field("Name", "name", g.name) + checks(g.members), () => {
    if (!val("name") || !selected().length) return false;
    g.name = val("name");
    g.members = selected();
    if (!id) S.groups.push(g);
  });
}
function target() {
  return [...S.people, ...S.groups].find((x) => x.id === person);
}
let profileId;

function showProfile(id) {
  profileId = id;
  go("Profile");
}

function profileCardGroups(
  profile,
  answers,
  headingLevel = "h3",
  decks = S.decks,
) {
  return decks
    .map((deck) => {
      const cards = deck.cards.filter(
        (card) =>
          (!card.owner || card.owner === profile.id) &&
          answers.includes(profile.ratings?.[card.id]),
      );
      if (!cards.length) return "";
      return `<section class="profile-card-group"><${headingLevel}>${esc(deck.name)}</${headingLevel}>
      <ul class="profile-card-list">${cards
        .map((card) => {
          const answer = profile.ratings[card.id];
          const label =
            answer === "B" && card.alt
              ? card.alt
              : answer === "both" && card.alt
                ? `${card.text} or ${card.alt}`
                : card.text;
          const note = profile.details?.[card.id];
          return `<li><span class="profile-card-label">${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ""}</li>`;
        })
        .join("")}</ul>
    </section>`;
    })
    .join("");
}

function profilePage() {
  const profile = S.people.find((item) => item.id === profileId);
  if (!profile) return people();
  const facts = [
    ["Birthday", displayProfileDate(profile.birthday)],
    ["Anniversary", displayProfileDate(profile.anniversary)],
    [
      "Gift budget",
      profile.budget !== "" && profile.budget != null
        ? money(profile.budget)
        : "",
    ],
  ].filter(([, value]) => value);
  const notes = [
    ["Observations", profile.notes],
    ["Things they want", profile.wants],
    ["Favourite shops and styles", profile.shops],
  ].filter(([, value]) => value);
  const practical = [
    ["Sizes and useful details", profile.sizes],
    ["Address", profile.address],
  ].filter(([, value]) => value);
  const confirmed = profileCardGroups(profile, ["yes", "A", "B", "both"]);
  const originalAnswers = profileCardGroups(
    profile,
    ["yes", "A", "B", "both", "maybe"],
    "h4",
    S.legacyDecks,
  );
  const tentative = profileCardGroups(profile, ["maybe"], "h4");
  const excluded = profileCardGroups(profile, ["exclude"], "h4");
  const gifts = S.gifts.filter((gift) => gift.recipients.includes(profile.id));
  const fields = (entries) =>
    entries
      .map(([label, value]) => `<dt>${label}</dt><dd>${esc(value)}</dd>`)
      .join("");

  return `<section class="profile-overview">
    ${btn("Back to People", "go('People')", "secondary")}
    <h2>${esc(profile.name)}</h2>
    ${profile.relationship ? `<p class="profile-relationship">${esc(profile.relationship)}</p>` : ""}
    ${facts.length ? `<dl class="profile-facts">${fields(facts)}</dl>` : ""}
    ${personGiftActions(profile.id)}
    <div class="row">${btn("Discover", `chooseDiscovery('person','${profile.id}')`, "secondary")}
      ${btn("Edit profile", `editPerson('${profile.id}')`, "secondary")}</div>
  </section>
  <details class="panel" open><summary>Confirmed interests and preferences</summary>
    ${confirmed || "<p>No confirmed interests or preferences yet. Sort a few cards in Discover to build this overview.</p>"}</details>
  ${notes.length ? `<details class="panel" open><summary>Notes for gifting</summary><dl class="profile-notes">${fields(notes)}</dl></details>` : ""}
  ${profileDeckProgress(profile)}
  ${
    originalAnswers
      ? `<details class="panel"><summary>Previous deck answers</summary>
    <p>Saved while the redesigned decks were active.</p>${originalAnswers}</details>`
      : ""
  }
  ${tentative ? `<details class="panel"><summary>Possible interests</summary>${tentative}</details>` : ""}
  ${
    excluded || profile.avoid
      ? `<details class="panel"><summary>Things they own or would avoid</summary>
    ${profile.avoid ? `<p class="profile-note">${esc(profile.avoid)}</p>` : ""}${excluded}</details>`
      : ""
  }
  ${practical.length ? `<details class="panel"><summary>Practical details</summary><dl class="profile-notes">${fields(practical)}</dl></details>` : ""}
  ${profileYearlyGifts(profile)}
  ${giftLists(gifts)}`;
}

function personGiftActions(recipientId, planId = "") {
  return `<div class="gift-entry-actions">
    ${btn("+ Gift", `editGift(null,null,{recipientId:'${recipientId}',planId:'${planId}',personEntry:true})`)}
    ${scanGiftButton(planId, recipientId)}</div>`;
}

function giftListSection(label, gifts, initiallyOpen = false) {
  if (!gifts.length) return "";
  return `<details class="panel"${initiallyOpen ? " open" : ""}><summary>${label} (${gifts.length})</summary>
    ${gifts.map(giftCard).join("")}</details>`;
}

function giftLists(gifts, labels = giftPhaseLabels) {
  return Object.entries(labels)
    .map(([phase, label]) =>
      giftListSection(
        label,
        gifts.filter((gift) => giftPhase(gift) === phase),
      ),
    )
    .join("");
}
function progressSummary(decks) {
  return `<span>${decks.filter((item) => item.quickDone).length}/${decks.length} Quick complete</span>
    <span>${decks.filter((item) => item.complete).length}/${decks.length} decks complete</span>`;
}

function progressDeckList(profile, decks) {
  return `<ul class="progress-decks">${decks
    .map((item) => {
      const {
        deck,
        reviewed,
        total,
        quickReviewed,
        quickTotal,
        quickDone,
        complete,
      } = item;
      let status = "Not started";
      if (complete) status = "✓ Deck complete";
      else if (quickDone) status = "✓ Quick complete";
      else if (reviewed > 0) status = "In progress";
      return `<li>
      <div class="progress-deck-heading"><strong>${esc(deck.name)}</strong><span class="progress-status ${quickDone || complete ? "progress-achieved" : ""}">${status}</span></div>
      <progress value="${reviewed}" max="${total}" aria-label="${esc(deck.name)} cards reviewed"></progress>
      <div class="progress-deck-heading"><small>Quick ${quickReviewed}/${quickTotal} · All cards ${reviewed}/${total}</small>
      ${btn(complete ? "Review" : reviewed ? "Continue" : "Start", `openProgressDeck('${profile.id}','${deck.id}','${complete ? "full" : quickDone ? "smart" : "quick"}',${complete})`, "secondary")}</div>
    </li>`;
    })
    .join("")}</ul>`;
}

function profileDeckProgress(profile, answers, id = "") {
  const decks = S.decks
    .map((deck) => deckProgress(deck, profile, answers))
    .filter((item) => item.total);
  return decks.length
    ? `<details class="panel" id="${esc(id)}"><summary>Deck progress</summary>
    <p class="progress-summary">${progressSummary(decks)}</p>${progressDeckList(profile, decks)}</details>`
    : "";
}

function deckProgressPage() {
  const people = alphabetical(S.people).map((profile) => ({
    profile,
    decks: S.decks
      .map((deck) => deckProgress(deck, profile))
      .filter((item) => item.total),
  }));
  const decks = people.flatMap((item) => item.decks);
  return `${btn("Back to People", "go('People')", "secondary")}
    <h2>Deck progress</h2>
    ${
      people.length
        ? `
      ${panel(`<h3>Across ${people.length} ${people.length === 1 ? "person" : "people"}</h3>
        <p class="progress-summary">${progressSummary(decks)}</p>
        <p>${decks.reduce((total, item) => total + item.reviewed, 0)} cards reviewed</p>
        <small>Tracks profile answers, including Don’t know. Occasion-only answers are tracked in Discover.</small>`)}
      <details class="panel"><summary>By deck</summary>
        <ul class="progress-decks">${S.decks
          .map((deck) => {
            const eligible = decks.filter((item) => item.deck.id === deck.id);
            return eligible.length
              ? `<li><strong>${esc(deck.name)}</strong><p class="progress-summary">${progressSummary(eligible)}</p></li>`
              : "";
          })
          .join("")}</ul></details>
      ${people
        .map(
          ({ profile, decks: items }) => `<details class="panel">
        <summary>${esc(profile.name)}</summary>
        <p class="progress-summary">${progressSummary(items)}</p>
        ${items.length ? progressDeckList(profile, items) : "<p>No cards are available for this person.</p>"}
      </details>`,
        )
        .join("")}`
        : "<p>Add a person to start tracking deck progress.</p>"
    }`;
}

const giftStates = [
  "Idea",
  "Shortlisted",
  "Decided",
  "Ordered / making",
  "Received / made",
  "Wrapped",
  "Given",
];
const giftStageActions = {
  "Received / made": "Mark received",
  Wrapped: "Mark wrapped",
  Given: "Mark given",
};

function nextGiftStage(status) {
  return giftStates[giftStates.indexOf(status) + 1];
}

let giftView = "proposed";
let giftRecipientFilter = "";
const giftPhaseLabels = {
  backlog: "Backlog",
  proposed: "Occasion plans",
  history: "Gift history",
};

function giftPhase(gift) {
  if (
    ["Received / made", "Wrapped", "Given"].includes(gift.status) ||
    (gift.status === "Ordered / making" && gift.method === "Buy")
  )
    return "history";
  return gift.occasion ? "proposed" : "backlog";
}

function presentsPage() {
  const gifts = S.gifts.filter(
    (gift) =>
      !giftRecipientFilter || gift.recipients.includes(giftRecipientFilter),
  );
  const counts = Object.fromEntries(
    Object.keys(giftPhaseLabels).map((phase) => [
      phase,
      gifts.filter((gift) => giftPhase(gift) === phase).length,
    ]),
  );
  const messages = {
    backlog:
      "Save an idea here until you’re ready to propose it for an occasion.",
    proposed: "Gifts proposed for an occasion will appear here.",
    history: "Bought or made gifts will appear here.",
  };

  return `<h2>Gifts</h2><div data-screen-actions>
      ${
        S.people.length
          ? `<button type="button" class="secondary icon-button${giftRecipientFilter ? " is-filtered" : ""}" aria-label="Filter gifts" title="Filter gifts" aria-haspopup="dialog" ${giftRecipientFilter ? 'aria-describedby="activeGiftFilter"' : ""} onclick="editGiftFilter()">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#settings-gear"></use></svg>
      </button>`
          : ""
      }
    </div><div class="gift-toolbar">
    ${btn("+ Add gift", "editGift()")}${scanGiftButton("", giftRecipientFilter)}${btn("Occasions", "go('Occasions')", "secondary")}${btn("Yearly gifts", "go('Yearly gifts')", "secondary")}</div>
    <div class="gift-views" role="group" aria-label="Gift views">
      ${Object.entries(giftPhaseLabels)
        .map(
          ([phase, label]) =>
            `<button class="secondary" aria-pressed="${giftView === phase}" onclick="giftView='${phase}';render()">
          ${label} <span>${counts[phase]}</span></button>`,
        )
        .join("")}
    </div>
    ${giftRecipientFilter ? `<p id="activeGiftFilter" class="muted">Showing gifts for ${esc(personName(giftRecipientFilter))}</p>` : ""}
    ${giftView === "backlog" ? occasionBacklog() : ""}
    ${
      gifts
        .filter((gift) => giftPhase(gift) === giftView)
        .map((gift) => giftCard(gift))
        .join("") || `<p>${messages[giftView]}</p>`
    }`;
}

function editGiftFilter() {
  modal(
    "Filter gifts",
    `<label for="giftRecipientFilter">Recipient</label>
    ${select("giftRecipientFilter", [["", "Everyone"], ...alphabetical(S.people).map((profile) => [profile.id, profile.name])], giftRecipientFilter)}`,
    () => {
      giftRecipientFilter = val("giftRecipientFilter");
    },
    "Apply",
    render,
    false,
  );
}

function giftCard(g) {
  const plannedOccasion = S.occasions.find((o) => o.id === g.occasion);
  const personAndOccasion = [recipients(g.recipients), plannedOccasion?.name]
    .filter(Boolean)
    .join(" · ");
  const phase = giftPhase(g);
  const status =
    phase === "history" && g.status === "Ordered / making"
      ? "Bought · awaiting delivery"
      : g.status || "Idea";
  const price = [g.actual, g.committed, g.estimate].find(
    (value) => value !== "" && value != null,
  );
  const nextAction = giftStageActions[nextGiftStage(g.status)];
  const controls =
    phase === "backlog"
      ? btn("Propose for occasion", `proposeGift('${g.id}')`)
      : phase === "proposed"
        ? `${g.method === "Make" ? btn("Mark made", `markGiftAcquired('${g.id}')`) : ""}
        ${btn("Move occasion", `proposeGift('${g.id}')`, "secondary")}
        ${btn("Return to backlog", `returnGiftToBacklog('${g.id}')`, "secondary")}`
        : nextAction
          ? btn(nextAction, `advanceGift('${g.id}')`)
          : "";

  return panel(
    `<h3 id="gift-title-${g.id}" tabindex="-1">${esc(g.name)}</h3>
    ${personAndOccasion ? `<p class="gift-recipient">${esc(personAndOccasion)}</p>` : ""}
    <div class="gift-meta"><span class="pill">${esc(status)}</span>${price === undefined ? "" : `<span>${esc(money(price))}</span>`}</div>
    ${g.supplier ? `<p class="gift-recipient">${esc(g.supplier)}</p>` : ""}
    ${g.clothingSize ? `<p>Size ${esc(g.clothingSize)}</p>` : ""}
    ${g.productCode ? `<p>Product code ${esc(g.productCode)}</p>` : ""}
    ${g.photo ? `<img class="gift-photo" src="${esc(g.photo)}" alt="Photo of ${esc(g.name)}" loading="lazy">` : ""}
    ${g.notes ? `<details class="gift-notes"><summary>Notes</summary><p>${esc(g.notes)}</p></details>` : ""}
    <div class="row gift-actions">
      <button type="button" aria-expanded="false" aria-controls="gift-shopping-${g.id}" onclick="toggleGiftShopping(this)">Buy</button>
      ${phase !== "history" ? btn("Record purchase", `recordGiftPurchase('${g.id}')`, "secondary") : ""}
      ${controls}${btn("Edit", `editGift('${g.id}')`, "secondary")}${btn("Duplicate", `duplicateGift('${g.id}')`, "secondary")}
    </div>
    <div class="row gift-shopping" id="gift-shopping-${g.id}" hidden>
      <a href="https://www.google.com/search?q=${encodeURIComponent(g.name + " gift UK")}" target="_blank" rel="noopener">Google</a>
      <a href="https://www.amazon.co.uk/s?k=${encodeURIComponent(g.name)}" target="_blank" rel="noopener">Amazon</a>
      <a href="https://www.etsy.com/uk/search?q=${encodeURIComponent(g.name)}" target="_blank" rel="noopener">Etsy</a></div>`,
    "gift-card",
  );
}

function toggleGiftShopping(button) {
  const choices = $(button.getAttribute("aria-controls"));
  button.setAttribute("aria-expanded", String(choices.hidden));
  choices.hidden = !choices.hidden;
}

function proposeGift(id) {
  const gift = S.gifts.find((item) => item.id === id);
  if (!gift || giftPhase(gift) === "history") return;
  const move = Boolean(gift.occasion);
  modal(
    move ? "Move to another occasion" : "Propose for an occasion",
    `<p>${esc(gift.name)}</p><label for="proposalOccasion">Occasion</label>
    ${select("proposalOccasion", [["", "Choose an occasion"], ...occOpts().slice(1)], gift.occasion)}`,
    () => {
      const selection = val("proposalOccasion");
      if (!selection) return false;
      gift.occasion = resolveOccasion(selection);
      if (!move && gift.status !== "Ordered / making")
        gift.status = "Shortlisted";
      if (page === "Gifts") giftView = "proposed";
    },
    move ? "Move gift" : "Propose",
  );
}

function chooseBacklogGift(occasionId) {
  const backlog = S.gifts.filter((gift) => giftPhase(gift) === "backlog");
  modal(
    "Choose from backlog",
    `<label for="backlogGift">Gift idea</label>
    ${select(
      "backlogGift",
      [
        ["", "Choose a gift idea"],
        ...backlog.map((gift) => [
          gift.id,
          [gift.name, recipients(gift.recipients)].filter(Boolean).join(" · "),
        ]),
      ],
      "",
    )}`,
    () => {
      const gift = backlog.find((item) => item.id === val("backlogGift"));
      if (!gift) return false;
      gift.occasion = occasionId;
      gift.status = "Shortlisted";
    },
    "Propose",
  );
}

function returnGiftToBacklog(id) {
  const gift = S.gifts.find((item) => item.id === id);
  if (!gift || giftPhase(gift) !== "proposed") return;
  gift.occasion = "";
  gift.status = "Idea";
  if (page === "Gifts") giftView = "backlog";
  save();
  render();
}

function recordGiftPurchase(id) {
  const gift = S.gifts.find((item) => item.id === id);
  if (!gift || giftPhase(gift) === "history") return;
  modal(
    "Record purchase",
    `<p>${esc(gift.name)}</p>${giftShopFields(gift)}
    <label for="purchaseStage">Status</label>
    ${select(
      "purchaseStage",
      [
        ["Ordered / making", "Ordered · awaiting delivery"],
        ["Received / made", "Received"],
      ],
      "Ordered / making",
    )}` + field("Price paid (£)", "buyPrice", gift.actual, "number"),
    () => {
      const price = $("buyPrice");
      if (
        price.validity.badInput ||
        (price.value !== "" && Number(price.value) < 0)
      ) {
        price.min = "0";
        price.reportValidity();
        return false;
      }
      return persistGift({
        ...gift,
        supplier: selectedGiftShop(),
        actual: price.value,
        method: "Buy",
        status: val("purchaseStage"),
      });
    },
    "Save purchase",
    renderAfterGiftSave,
    false,
  );
  $("buyPrice").step = "0.01";
  setupGiftShop();
}

function markGiftAcquired(id) {
  const gift = S.gifts.find((item) => item.id === id);
  if (!gift || giftPhase(gift) !== "proposed" || gift.method !== "Make") return;
  const previous = gift.status;
  gift.status = "Received / made";
  if (!save()) {
    gift.status = previous;
    return;
  }
  if (page === "Gifts") giftView = "history";
  render();
}

function moveGiftStages(occasionId, recipientId = "") {
  const gifts = S.gifts.filter(
    (gift) =>
      gift.occasion === occasionId &&
      (!recipientId || gift.recipients.includes(recipientId)),
  );
  if (!gifts.length) return;
  modal(
    "Move gifts to a stage",
    `<label for="bulkGiftStage">New stage</label>${select("bulkGiftStage", [["", "Choose a stage"], ...giftStates.map((stage) => [stage, stage])], "")}
    <fieldset><legend>Select gifts</legend>
    ${gifts.map((gift) => `<label class="inline-check"><input type="checkbox" name="bulkGift" value="${gift.id}"> ${esc(gift.name)}${gift.recipients.length ? ` · ${esc(recipients(gift.recipients))}` : ""}</label>`).join("")}</fieldset>
    <p id="bulkGiftStatus" role="status"></p>`,
    () => {
      const ids = new Set(
        [...$("modal").querySelectorAll("[name=bulkGift]:checked")].map(
          (input) => input.value,
        ),
      );
      const stage = val("bulkGiftStage");
      if (!ids.size || !giftStates.includes(stage)) {
        $("bulkGiftStatus").textContent =
          "Choose a stage and select at least one gift.";
        return false;
      }
      const previous = S.gifts;
      const selectedGifts = new Set(gifts.filter((gift) => ids.has(gift.id)));
      S.gifts = S.gifts.map((gift) =>
        selectedGifts.has(gift) ? { ...gift, status: stage } : gift,
      );
      if (save()) return true;
      S.gifts = previous;
      return false;
    },
    "Move selected",
    render,
    false,
  );
}
function advanceGift(id) {
  const gift = S.gifts.find((item) => item.id === id);
  if (!gift) return;
  const next = nextGiftStage(gift.status);
  if (!next) return;
  const previous = gift.status;
  gift.status = next;
  if (!save()) {
    gift.status = previous;
    return;
  }
  render();
}
function singlePlanRecipient(id) {
  const recipients =
    S.occasions.find((item) => item.id === id)?.recipients ?? [];
  return recipients.length === 1 ? recipients : [];
}

function giftStatusOptions(
  occasionId,
  existingStatus,
  allowUnassignedOrder = false,
) {
  return giftStates
    .filter(
      (status) =>
        occasionId ||
        status === existingStatus ||
        (allowUnassignedOrder && status === "Ordered / making") ||
        ["Idea", "Received / made", "Wrapped", "Given"].includes(status),
    )
    .map((status) => [status, status]);
}

function duplicateGift(id) {
  const original = S.gifts.find((gift) => gift.id === id);
  if (!original) return;
  const { yearlyGiftId, yearlyGiftYear, ...copy } = original;
  editGift(null, null, {
    draft: { ...copy, id: uid() },
    afterSave: (gift) => {
      if (page === "Gifts" && !gift.recipients.includes(giftRecipientFilter))
        giftRecipientFilter = "";
      renderAfterGiftSave(gift);
    },
  });
}

function editGift(
  id,
  idea,
  {
    planId = "",
    recipientId = "",
    personEntry = false,
    draft,
    afterSave = renderAfterGiftSave,
  } = {},
) {
  const t = target(),
    g = draft ??
      S.gifts.find((x) => x.id === id) ?? {
        id: uid(),
        recipients: recipientId
          ? [recipientId]
          : planId
            ? singlePlanRecipient(planId)
            : page === "Discover"
              ? t?.members || [person].filter(Boolean)
              : giftRecipientFilter
                ? [giftRecipientFilter]
                : [],
        occasion: planId,
        status: planId ? "Shortlisted" : "Idea",
        name: idea?.title || "",
        notes: idea
          ? [
              idea.description,
              idea.why,
              idea.interests,
              idea.emotion,
              idea.cost,
              idea.effort,
              idea.personalisation,
            ]
              .filter(Boolean)
              .join("\n")
          : "",
      };
  const addEntry =
    Boolean(draft) || personEntry || (!id && !idea && page === "Gifts");
  const quickIdea = !id && !planId && !addEntry;
  const chooseOccasion = addEntry && !planId;
  const plan =
    S.occasions.find((item) => item.id === planId) ?? automaticOccasion(planId);
  const giftOccasion = () =>
    chooseOccasion ? val("giftOccasion") : g.occasion;
  const occasionOptions = (recipientIds) =>
    occOpts(true, (item) =>
      (recipientIds.length ? recipientIds : [""]).some((recipient) =>
        occasionAppliesToPerson(item, recipient),
      ),
    );
  const details =
    (!quickIdea
      ? `<label for="method">Make or buy</label>${select(
          "method",
          [
            ["", "Undecided"],
            ["Make", "Make"],
            ["Buy", "Buy"],
            ["Other", "Other"],
          ],
          g.method,
        )}`
      : "") +
    field("Estimated cost (£)", "estimate", g.estimate, "number") +
    (!quickIdea
      ? field("Actual cost (£)", "actual", g.actual, "number") +
        field("Gift deadline", "deadline", g.deadline, "date") +
        field("Delivery date", "delivery", g.delivery, "date") +
        field("Order reference", "reference", g.reference) +
        field("Barcode", "giftBarcode", g.barcode) +
        field("Product link", "url", g.url) +
        field("Committed cost (£)", "committed", g.committed, "number")
      : "") +
    area("Notes", "notes", g.notes) +
    giftDetailsFields(g);

  modal(
    draft
      ? "Duplicate gift"
      : addEntry
        ? "Add gift"
        : quickIdea
          ? "Save gift idea"
          : "Gift",
    (!id && !personEntry && !draft
      ? '<button id="scanInstead" type="button" class="secondary">Scan barcode</button>'
      : "") +
      (personEntry && plan ? `<p>${esc(plan.name)}</p>` : "") +
      field("Name / idea", "name", g.name) +
      `<fieldset id="giftRecipients" class="gift-recipient-fields"><legend>Recipients</legend>${checks(g.recipients)}</fieldset>` +
      (chooseOccasion
        ? `<label for="giftOccasion">Occasion (optional)</label>${select("giftOccasion", occasionOptions(g.recipients), g.occasion)}`
        : "") +
      (!quickIdea
        ? `<label for="status">Status</label>${select("status", giftStatusOptions(g.occasion, g.status, chooseOccasion), g.status)}`
        : "") +
      (addEntry
        ? `<details class="gift-entry-details"><summary>Costs, shop, photo and other details</summary>${details}</details>`
        : details) +
      (id
        ? `<div class="row">
        ${g.recipients.length ? btn(g.yearlyGiftId && S.yearlyGifts.some((rule) => rule.id === g.yearlyGiftId) ? "Edit yearly gift" : "Repeat yearly", `yearlyGiftFromRecord('${id}')`, "secondary") : ""}
        ${btn("Delete", `deleteGift('${id}')`, "danger")}</div>`
        : "") +
      (addEntry ? '<p id="giftEntryStatus" role="status"></p>' : ""),
    () => {
      const name = val("name").trim();
      if (!name || (personEntry && !selected().length)) {
        const feedback = $("giftEntryStatus");
        if (feedback)
          feedback.textContent = !name
            ? "Enter a gift name."
            : "Choose a recipient.";
        return false;
      }
      const occasionId = giftOccasion();
      const status = val("status") || g.status;
      const method =
        val("method") ||
        (chooseOccasion && !occasionId && status === "Ordered / making"
          ? "Buy"
          : "");
      return persistGift({
        ...g,
        ...giftFormFields(),
        occasion: occasionId,
        status,
        method,
      });
    },
    draft ? "Save copy" : "Save",
    afterSave,
    false,
  );
  setupGiftDetails(g.photo);
  if ($("scanInstead")) {
    $("scanInstead").onclick = () =>
      recordPurchase(giftOccasion(), "", giftFormFields(), afterSave);
  }
  if (chooseOccasion) {
    const picker = $("giftOccasion");
    const status = $("status");
    picker.onchange = () => {
      const next = giftStatusOptions(picker.value, undefined, true);
      const preferred =
        picker.value && status.value === "Idea" ? "Shortlisted" : status.value;
      const value = next.some(([id]) => id === preferred) ? preferred : "Idea";
      status.innerHTML = opts(next, value);
    };
    $("giftRecipients").onchange = () => {
      const previous = picker.value;
      picker.innerHTML = opts(occasionOptions(selected()), previous);
      if (picker.value !== previous) picker.onchange();
    };
  }
}

function giftFormFields() {
  return {
    name: val("name"),
    recipients: selected(),
    estimate: val("estimate"),
    actual: val("actual"),
    deadline: val("deadline"),
    url: val("url"),
    delivery: val("delivery"),
    reference: val("reference"),
    ...giftDetailsValues(),
    barcode: val("giftBarcode").trim(),
    committed: val("committed"),
    notes: val("notes"),
  };
}
function deleteGift(id) {
  if (!confirm("Delete this record?")) return;
  S.gifts = S.gifts.filter((x) => x.id !== id);
  save();
  $("modal").close();
  render();
}
function dateRows(year = new Date().getFullYear()) {
  const events = automaticOccasions(year);
  const rows = S.occasions
    .filter((plan) => plan.date)
    .map((plan) => ({
      name: plan.name,
      date: plan.date,
      occasionId: plan.id,
    }));
  for (const event of events) {
    if (existingAutomaticPlan(event)) continue;
    rows.push({
      name: event.field || event.templateId ? event.name : "Christmas",
      date: event.date,
      occasionId: event.id,
      personId: event.recipients[0],
    });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
let planId = "";
const expandedOccasionStages = new Set();

function openOccasion(id) {
  planId = resolveOccasion(id);
  if (planId !== id && !save()) return;
  go("Occasion plan");
}

function occasionsPage() {
  const now = new Date();
  const today = localCalendarDate(now);
  const plans = [...S.occasions, ...upcomingAutomaticOccasions(now)];
  const upcoming = plans
    .filter((plan) => !isArchivedOccasion(plan, today))
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const past = plans
    .filter((plan) => isArchivedOccasion(plan, today))
    .sort((a, b) => b.date.localeCompare(a.date));
  const cards = (items) =>
    items
      .map((o) =>
        panel(`<h3>${esc(o.name)}</h3>
      <p>${esc(displayProfileDate(o.date))}${o.recurring ? " · Repeats annually" : ""}</p>
      <p>${S.gifts.filter((g) => g.occasion === o.id).length} gifts · ${S.greetings.filter((g) => g.occasion === o.id).length} greeting cards</p>
      ${btn("Open plan", `openOccasion('${o.id}')`)}`),
      )
      .join("");
  return `<h2>Occasions</h2>${btn("+ Occasion", "editOcc()")}
    ${upcoming.length ? cards(upcoming) : "<p>No upcoming occasions.</p>"}
    ${past.length ? `<details class="panel"><summary>Archived occasions · ${past.length}</summary>${cards(past)}</details>` : ""}`;
}

function occasionPlan() {
  const plan = S.occasions.find((o) => o.id === planId);
  if (!plan) return occasionsPage();
  const gifts = S.gifts.filter((g) => g.occasion === plan.id);
  const stages = new Map(giftStates.map((status) => [status, []]));
  for (const gift of gifts)
    (stages.get(gift.status) ?? stages.get("Idea")).push(gift);
  return `${btn("All occasions", "go('Occasions')", "secondary")}
    <div class="page-heading"><h2>${esc(plan.name)}</h2>
    <p>${esc(displayProfileDate(plan.date))}${plan.recurring ? " · Repeats annually" : ""}</p>
    ${plan.budget !== "" && plan.budget != null ? `<p>Budget ${money(plan.budget)}</p>` : ""}</div>
    <div class="gift-entry-actions">${btn("+ Gift", `editGift(null,null,{planId:'${plan.id}'})`)}${scanGiftButton(plan.id)}</div>
    ${occasionRecipientsPanel(plan, gifts)}
    ${yearlyGiftReminders(plan)}
    <div class="row">
      ${S.gifts.some((gift) => giftPhase(gift) === "backlog") ? btn("Choose from backlog", `chooseBacklogGift('${plan.id}')`, "secondary") : ""}
      ${gifts.length ? btn("Move gifts to a stage", `moveGiftStages('${plan.id}')`, "secondary") : ""}
      ${btn("Edit occasion", `editOcc('${plan.id}')`, "secondary")}</div>
    ${
      gifts.length
        ? [...stages]
            .map(([status, stage]) => {
              return stage.length
                ? `<details class="occasion-stage" ${expandedOccasionStages.has(status) ? "open" : ""}>
        <summary onclick="if(this.parentElement.open) expandedOccasionStages.delete('${status}'); else expandedOccasionStages.add('${status}')">
          <h3>${esc(status)} <span class="occasion-stage-count">${stage.length}</span></h3>
        </summary>
        <div class="occasion-stage-gifts">${stage.map((gift) => giftCard(gift)).join("")}</div></details>`
                : "";
            })
            .join("")
        : "<p>No gifts planned yet.</p>"
    }`;
}

function occasionRecipientsPanel(plan, gifts) {
  const checked = new Set(plan.recipients ?? []);
  const people = alphabetical(S.people).filter(
    (person) =>
      checked.has(person.id) ||
      gifts.some((gift) => gift.recipients.includes(person.id)),
  );
  const row = esc(
    JSON.stringify({ name: plan.name, date: plan.date, occasionId: plan.id }),
  );
  const rows = people.map((profile) => {
    const own = gifts.filter((gift) => gift.recipients.includes(profile.id));
    const bought = own.filter((gift) => giftPhase(gift) === "history").length;
    const planned = own.length - bought;
    const status = own.length
      ? [
          planned ? `${planned} planned` : "",
          bought ? `${bought} bought or made` : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "No gift planned";
    return `<li><div><button class="recipient-name" onclick="openEventPerson('${profile.id}', ${row}, 'Occasion plan')">${esc(profile.name)}</button>
      <small>${status}</small><small>Spent ${money(recipientGiftSpend(own, profile.id))}</small></div>
      <div class="gift-entry-actions">${btn("+ Gift", `editGift(null,null,{planId:'${plan.id}',recipientId:'${profile.id}'})`, "secondary")}${scanGiftButton(plan.id, profile.id)}</div></li>`;
  });
  return panel(`<div class="row"><h3>Who to buy for</h3>${btn("Choose recipients", `editOccasionRecipients('${plan.id}')`, "secondary")}</div>
    ${
      rows.length
        ? `<label for="occasionGiftPerson">Go to gifts for</label>
      <select id="occasionGiftPerson" onchange="if(this.value) openEventPerson(this.value, ${row}, 'Occasion plan')">
      ${opts([["", "Choose a recipient"], ...people.map((profile) => [profile.id, profile.name])], "")}</select>
      <details><summary>Recipient overview</summary><ul class="occasion-recipients">${rows.join("")}</ul>
      ${gifts.some((gift) => gift.recipients.length > 1 && Number(gift.actual)) ? '<p class="muted">Joint gift costs are split between recipients.</p>' : ""}</details>`
        : "<p>Choose the people you’re buying or making gifts for.</p>"
    }`);
}

function editOccasionRecipients(id) {
  const plan = S.occasions.find((item) => item.id === id);
  modal("Who are you buying for?", checks(plan.recipients), () => {
    plan.recipients = selected();
  });
}
function calendar() {
  return `<h2>Calendar</h2><div class="row">${btn("+ Occasion", "editOcc()")}
    ${btn("Occasions", "go('Occasions')", "secondary")}${btn("Print calendar", "printCalendar()", "secondary")}</div>
    ${panel(
      `<div class="event-actions">${[...dateRows(), ...deadlineRows()]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(calendarEventRow)
        .join("")}</div>`,
    )}`;
}

function editOcc(id) {
  const o = S.occasions.find((x) => x.id === id) || { id: uid() };
  modal(
    "Occasion",
    field("Name", "name", o.name) +
      field("Date", "date", o.date, "date") +
      field("Overall budget (£)", "budget", o.budget, "number") +
      (S.people.length
        ? `<fieldset><legend>Recipients (optional)</legend>${checks(o.recipients)}</fieldset>`
        : "") +
      field("Reminder days before", "reminder", o.reminder ?? 28, "number") +
      `<label class="inline-check"><input id="recurring" type="checkbox" ${o.recurring ? "checked" : ""}> Repeat annually</label>`,
    () => {
      if (!val("name").trim() || !val("date")) {
        alert("Enter an occasion name and a date.");
        return false;
      }
      Object.assign(o, {
        name: val("name").trim(),
        date: val("date"),
        budget: val("budget"),
        recipients: selected(),
        reminder: val("reminder"),
        recurring: $("recurring").checked,
      });
      if (!id) S.occasions.push(o);
    },
    "Save",
    () => openOccasion(o.id),
  );
}
function decks() {
  return `<h2>Card decks</h2>
    <div class="deck-toolbar">
      ${btn("+ Deck", "editDeck()")}
      ${btn("Restore defaults", "restoreDefaults()", "secondary")}
      ${btn("Print decks", "printDecks()", "secondary")}
    </div>
    <div class="decks-list">${S.decks
      .map(
        (d) => `
      <article class="panel deck-panel" style="--deck-colour:${d.color}">
        <div class="deck-heading">
          <h3>${esc(d.name)}</h3>
          <span class="pill deck-count">${d.cards.length} ${d.cards.length === 1 ? "card" : "cards"}</span>
        </div>
        <div class="deck-actions">
          ${btn("Edit deck", `editDeck('${d.id}')`, "secondary")}
          ${btn("+ Card", `editCard('${d.id}')`)}
          ${btn("Browse", `browse('${d.id}')`, "secondary")}
          ${btn("Print", `printDecks('${d.id}')`, "secondary")}
        </div>
      </article>`,
      )
      .join("")}</div>`;
}
function editDeck(id) {
  let d = S.decks.find((x) => x.id === id) || {
    id: uid(),
    cards: [],
    color: "#dcd0eb",
  };
  modal(
    "Deck",
    field("Name", "name", d.name) +
      field("Colour", "color", d.color, "color") +
      `<label for="kind">Card format</label>${select(
        "kind",
        [
          ["mixed", "Allow either format"],
          ["single", "Single ideas"],
          ["pair", "Pairs of alternatives"],
        ],
        d.kind || "mixed",
      )}`,
    () => {
      if (!val("name")) return false;
      d.name = val("name");
      d.color = val("color");
      d.kind = val("kind");
      if (!id) S.decks.push(d);
    },
  );
}
function editCard(did, cid) {
  let d = S.decks.find((x) => x.id === did),
    c = d.cards.find((x) => x.id === cid) || { id: uid() };
  modal(
    "Card",
    field("Text", "text", c.text) +
      field("Alternative (optional)", "alt", c.alt) +
      `<label>Available to</label>${select("owner", [["", "Everyone"], ...alphabetical(S.people).map((p) => [p.id, p.name])], c.owner || "")}<label>Parent card (optional)</label>${select("parent", [["", "None"], ...d.cards.filter((x) => x.id !== cid).map((x) => [x.id, x.text])], c.parent || "")}` +
      (cid
        ? `<div class="row">${btn("Delete", `removeCard('${did}','${cid}')`, "danger")}</div>`
        : ""),
    () => {
      if (!val("text").trim()) return false;
      if (d.kind === "pair" && !val("alt").trim()) {
        alert("Enter both alternatives.");
        return false;
      }
      if (d.kind === "single" && val("alt").trim()) {
        alert("Change the deck format to allow alternatives.");
        return false;
      }
      const parent = val("parent");
      const parents = new Map(d.cards.map((card) => [card.id, card.parent]));
      const seen = new Set([c.id]);
      for (let ancestor = parent; ancestor; ancestor = parents.get(ancestor)) {
        if (seen.has(ancestor)) {
          alert("Choose a parent that is outside this card’s branch.");
          return false;
        }
        seen.add(ancestor);
      }
      Object.assign(c, {
        text: val("text"),
        alt: val("alt"),
        owner: val("owner"),
        parent,
      });
      if (!cid) d.cards.push(c);
    },
  );
}
function removeCard(d, c) {
  if (confirm("Delete card?")) {
    S.decks.find((x) => x.id === d).cards = S.decks
      .find((x) => x.id === d)
      .cards.filter((x) => x.id !== c);
    save();
    $("modal").close();
    render();
  }
}
function download(name, data, type) {
  let u = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
function backup() {
  download(
    "gift-alchemy-backup.json",
    JSON.stringify(S, null, 2),
    "application/json",
  );
  S.settings.lastBackup = new Date().toISOString();
  save();
}
function settings() {
  return (
    `<h2>Settings</h2>` +
    panel(
      `<h3>Gift Alchemy v${document.querySelector('meta[name="gift-version"]').content}</h3>
      <div class="row"><button type="button" id="refreshNow" class="secondary">Refresh now</button><span role="status" id="appUpdateStatus"></span></div>`,
    ) +
    panel(aiSettingsPanel()) +
    panel(
      `<h3>Data & backups</h3>
      <div class="row">
        ${btn("Export backup", "backup()")}
        ${storageError ? btn("Download original data", "exportOriginal()", "secondary") : ""}
        ${btn("Clear local data", "clearLocalData()", "danger")}
        ${btn("Export CSV", "exportCsv()", "secondary")}
      </div>
      <label>Restore backup</label><input type="file" accept=".json" onchange="restore(this.files[0]);this.value=''"><p class="muted">Last backup: ${esc(S.settings.lastBackup || "Never")}. Data is stored in this browser. Clearing website data can delete it.</p>`,
    ) +
    panel(
      `<div class="row">${btn("Manage decks", "go('Decks')")}${btn("Calendar", "go('Calendar')", "secondary")}</div><p>Cloud sync is not enabled in V1.</p>`,
    )
  );
}
