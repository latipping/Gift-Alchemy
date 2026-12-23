const STORAGE_KEY = "giftAlchemyV1";
const SCHEMA_VERSION = 4;
const COLLECTIONS = [
  "people",
  "groups",
  "decks",
  "legacyDecks",
  "occasions",
  "gifts",
  "greetings",
  "feedback",
  "yearlyGifts",
];
const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;

function emptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    people: [],
    groups: [],
    decks: structuredClone(SEED),
    legacyDecks: [],
    occasions: [],
    gifts: [],
    shops: [],
    greetings: [],
    feedback: [],
    yearlyGifts: [],
    discovery: {},
    settings: {
      provider: "openai",
      model: "gpt-4o-mini",
      creativity: 3,
      effort: 3,
    },
  };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateIds(records, label) {
  const ids = new Set();
  for (const record of records) {
    if (
      !isRecord(record) ||
      typeof record.id !== "string" ||
      !SAFE_ID.test(record.id) ||
      ["__proto__", "constructor", "prototype"].includes(record.id) ||
      ids.has(record.id)
    ) {
      throw new Error("Invalid or duplicate identifier in " + label + ".");
    }
    ids.add(record.id);
  }
}

function validGiftPhoto(value) {
  return (
    typeof value === "string" &&
    value.length <= 48_000 &&
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value)
  );
}

function shopList(names) {
  const namesByKey = new Map();
  for (const name of names) {
    if (typeof name !== "string" || !name.trim()) continue;
    const cleaned = name.trim();
    const key = cleaned.toLowerCase();
    if (!namesByKey.has(key)) namesByKey.set(key, cleaned);
  }
  return [...namesByKey.values()];
}

function migrateState(data) {
  if (
    !isRecord(data) ||
    ![1, 2, 3, SCHEMA_VERSION].includes(data.schemaVersion ?? 1)
  ) {
    throw new Error("Unsupported backup or data version.");
  }
  for (const key of COLLECTIONS) {
    if (
      ["groups", "feedback", "yearlyGifts", "legacyDecks"].includes(key) &&
      data[key] === undefined
    )
      continue;
    if (!Array.isArray(data[key]) || !data[key].every(isRecord)) {
      throw new Error("Invalid " + key + " in backup.");
    }
    if (key !== "feedback") validateIds(data[key], key);
  }
  if (!data.decks.length)
    throw new Error("A backup must contain at least one deck.");
  validateIds([...data.people, ...(data.groups ?? [])], "recipients");
  const allDecks = [...data.decks, ...(data.legacyDecks ?? [])];
  validateIds(
    allDecks.flatMap((deck) => deck.cards ?? []),
    "cards",
  );
  for (const deck of allDecks) {
    if (
      !Array.isArray(deck.cards) ||
      typeof deck.name !== "string" ||
      !/^#[\da-f]{6}$/i.test(deck.color)
    ) {
      throw new Error("Invalid deck name, colour or cards.");
    }
    if (
      deck.cards.some(
        (card) =>
          typeof card.text !== "string" ||
          (card.alt != null && typeof card.alt !== "string"),
      )
    ) {
      throw new Error("Invalid card text.");
    }
  }
  for (const [key, field] of [
    ["groups", "members"],
    ["gifts", "recipients"],
    ["greetings", "recipients"],
    ["yearlyGifts", "recipients"],
  ]) {
    if (
      (data[key] ?? []).some(
        (record) =>
          !Array.isArray(record[field]) ||
          record[field].some(
            (id) => typeof id !== "string" || !SAFE_ID.test(id),
          ),
      )
    ) {
      throw new Error("Invalid recipient list in " + key + ".");
    }
  }
  if (
    data.occasions.some(
      (occasion) =>
        occasion.recipients !== undefined &&
        (!Array.isArray(occasion.recipients) ||
          occasion.recipients.some(
            (id) => typeof id !== "string" || !SAFE_ID.test(id),
          )),
    )
  ) {
    throw new Error("Invalid occasion recipient list.");
  }
  if (
    (data.yearlyGifts ?? []).some(
      (rule) =>
        typeof rule.name !== "string" ||
        typeof rule.active !== "boolean" ||
        typeof rule.schedule !== "string" ||
        !/^(?:christmas|(?:birthday|anniversary):[A-Za-z0-9_-]{1,128})$/.test(
          rule.schedule,
        ),
    )
  ) {
    throw new Error("Invalid yearly present.");
  }
  for (const person of [...data.people, ...(data.groups ?? [])]) {
    if (
      typeof person.name !== "string" ||
      ["ratings", "details", "overrides", "occasionDetails"].some(
        (key) => person[key] != null && !isRecord(person[key]),
      ) ||
      Object.values(person.overrides ?? {}).some((value) => !isRecord(value)) ||
      Object.values(person.occasionDetails ?? {}).some(
        (value) => !isRecord(value),
      )
    ) {
      throw new Error("Invalid profile or sorting choices.");
    }
  }
  if (
    (data.shops !== undefined &&
      (!Array.isArray(data.shops) ||
        data.shops.some((shop) => typeof shop !== "string"))) ||
    data.gifts.some(
      (gift) =>
        ["clothingSize", "productCode"].some(
          (key) => gift[key] != null && typeof gift[key] !== "string",
        ) ||
        (gift.photo != null &&
          gift.photo !== "" &&
          !validGiftPhoto(gift.photo)),
    )
  )
    throw new Error("Invalid shop or present details.");
  const state = emptyState();
  for (const key of COLLECTIONS) {
    if (data[key] !== undefined) state[key] = data[key];
  }
  state.shops = shopList([
    ...(data.shops ?? []),
    ...state.gifts.map((gift) => gift.supplier),
  ]);
  // Keep the retired deck in backups so custom cards and edits remain recoverable.
  const wrapping =
    state.decks.find((deck) => deck.id === "d5") ?? data.retiredWrappingDeck;
  if (isRecord(wrapping) && wrapping.id === "d5")
    state.retiredWrappingDeck = wrapping;
  state.decks = state.decks.filter((deck) => deck.id !== "d5");
  if (!state.decks.length) state.decks = structuredClone(SEED);
  const retiredIds = restoreOriginalDeckCards(state);

  const defaults = emptyState().settings;
  for (const key of Object.keys(defaults)) {
    if (typeof data.settings?.[key] === typeof defaults[key])
      defaults[key] = data.settings[key];
  }
  if (typeof data.settings?.lastBackup === "string")
    defaults.lastBackup = data.settings.lastBackup;
  for (const key of ["creativity", "effort"])
    defaults[key] = Math.min(5, Math.max(1, defaults[key]));
  state.settings = defaults;
  const { selection, sessions, combinations, saved } = data.discovery ?? {};
  state.discovery = {
    selection: isRecord(selection) ? selection : {},
    sessions: Object.fromEntries(
      Object.entries(isRecord(sessions) ? sessions : {}).filter(
        ([, session]) =>
          isRecord(session) &&
          Array.isArray(session.ids) &&
          session.ids.every(
            (id) => typeof id === "string" && !retiredIds.has(id),
          ) &&
          Number.isInteger(session.pos) &&
          session.pos >= 0 &&
          session.pos <= session.ids.length &&
          Array.isArray(session.history) &&
          session.history.every(
            (entry) =>
              Array.isArray(entry) &&
              Number.isInteger(entry[0]) &&
              entry[0] >= 0 &&
              entry[0] < session.ids.length &&
              (entry[1] == null || typeof entry[1] === "string"),
          ),
      ),
    ),
    combinations: Object.fromEntries(
      Object.entries(isRecord(combinations) ? combinations : {}).filter(
        ([, value]) =>
          isRecord(value) &&
          ["cards", "locks", "enabled"].every((key) => isRecord(value[key])),
      ),
    ),
    saved: Array.isArray(saved)
      ? saved.filter((entry) => isRecord(entry) && isRecord(entry.cards))
      : [],
  };
  for (const combination of Object.values(state.discovery.combinations)) {
    for (const [deckId, card] of Object.entries(combination.cards)) {
      if (retiredIds.has(card?.id)) {
        delete combination.cards[deckId];
        delete combination.locks[deckId];
      }
    }
  }
  // Fill in new built-in branches while respecting explicitly edited relationships.
  for (const seed of SEED) {
    const deck = state.decks.find((item) => item.id === seed.id);
    if (!deck) continue;
    const parents = new Map(seed.cards.map((card) => [card.id, card.parent]));
    const ids = new Set(deck.cards.map((card) => card.id));
    for (const card of deck.cards) {
      const parent = parents.get(card.id);
      if (card.parent === undefined && ids.has(parent)) card.parent = parent;
    }
  }
  return state;
}

function restoreOriginalDeckCards(state) {
  const retiredIds = new Set();
  for (const seed of SEED) {
    const deck = state.decks.find((item) => item.id === seed.id);
    if (!deck) continue;
    const archive = state.legacyDecks.find((item) => item.id === deck.id);
    const originalId = new RegExp(`^${seed.id}c[0-9]+$`);
    const isOriginal = (card) => originalId.test(card.id);
    const savedOriginal = (archive?.cards ?? []).filter(isOriginal);
    const redesigned = deck.cards.filter((card) =>
      card.id.startsWith(seed.id + "-new-"),
    );
    if (!redesigned.length && !savedOriginal.length) continue;

    const retained = deck.cards.filter(
      (card) => !card.id.startsWith(seed.id + "-new-"),
    );
    const retainedIds = new Set(retained.map((card) => card.id));
    const original = savedOriginal.length ? savedOriginal : seed.cards;
    deck.cards = [
      ...structuredClone(original.filter((card) => !retainedIds.has(card.id))),
      ...retained,
    ];
    redesigned.forEach((card) => retiredIds.add(card.id));
    const archivedCards = [
      ...(archive?.cards ?? []).filter((card) => !isOriginal(card)),
      ...redesigned,
    ];
    if (archive) archive.cards = archivedCards;
    else if (archivedCards.length)
      state.legacyDecks.push({ ...deck, cards: archivedCards });
  }
  state.legacyDecks = state.legacyDecks.filter((deck) => deck.cards.length);
  return retiredIds;
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return migrateState(raw === null ? emptyState() : JSON.parse(raw));
}

function writeState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
