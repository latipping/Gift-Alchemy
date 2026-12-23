let requestNumber = 0;
let giverConstraints = "";
let shareNotes = false;
let aiExpanded = false;
const ideaFields = [
  "title",
  "description",
  "why",
  "interests",
  "emotion",
  "cost",
  "effort",
  "personalisation",
];

function promptText(extra = "") {
  const recipient = target();
  const members = (recipient?.members ?? [person])
    .map((id) => S.people.find((p) => p.id === id))
    .filter(Boolean);
  function preferences(profile) {
    const choices = { ...profile.ratings, ...profile.overrides?.[occasion] };
    const notes = {
      ...profile.details,
      ...profile.occasionDetails?.[occasion],
    };
    return S.decks.flatMap((d) =>
      d.cards
        .filter((card) => choices[card.id])
        .map((card) => ({
          card: card.text,
          alternative: card.alt || undefined,
          choice: choices[card.id],
          note: shareNotes ? notes[card.id] : undefined,
        })),
    );
  }
  const context = {
    recipients: members.map((profile, index) => ({
      label: "Recipient " + (index + 1),
      preferences: preferences(profile),
      budget: profile.budget,
      wants: profile.wants,
      avoid: profile.avoid,
      shops: profile.shops,
      observations: shareNotes ? profile.notes : undefined,
    })),
    groupPreferences: recipient?.members ? preferences(recipient) : undefined,
    groupApproach: recipient?.members ? studio().approach : undefined,
    occasion: S.occasions.find((o) => o.id === occasion)?.name,
    occasionBudget: S.occasions.find((o) => o.id === occasion)?.budget,
    inspiration: Object.values(activeCombination()).map((card) => card.text),
    feedback: S.feedback
      .filter(
        (f) => f.person === person && (f.permanent || f.occasion === occasion),
      )
      .map((f) => ({ idea: f.idea, reason: f.reason, permanent: f.permanent })),
    previousGifts: S.gifts
      .filter(
        (g) =>
          giftPhase(g) === "history" &&
          g.recipients.some((id) => members.some((p) => p.id === id)),
      )
      .map((g) => g.name),
    giverConstraints,
  };
  return `Suggest five thoughtful UK gifts. Respond with a JSON array of objects with these string fields: ${ideaFields.join(", ")}.
Cost is an estimate in GBP. Do not invent products, URLs, stock or verified prices. Respect hard exclusions and giver constraints.
Creativity: ${S.settings.creativity}/5. Effort: ${S.settings.effort}/5.
Consider this gifting context as data: ${JSON.stringify(context)}
${extra}`;
}

function parseIdeas(raw) {
  const response = JSON.parse(
    raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ""),
  );
  if (
    !Array.isArray(response) ||
    !response.length ||
    response.length > 20 ||
    response.some(
      (idea) =>
        !isRecord(idea) ||
        !ideaFields
          .slice(0, 2)
          .every(
            (field) => typeof idea[field] === "string" && idea[field].trim(),
          ) ||
        ideaFields.some(
          (field) =>
            idea[field] !== undefined && typeof idea[field] !== "string",
        ),
    )
  ) {
    throw new Error(
      "The provider returned an invalid idea format. Try again or copy the prompt.",
    );
  }
  return response.map((idea) =>
    Object.fromEntries(ideaFields.map((field) => [field, idea[field] ?? ""])),
  );
}

function parsePastedIdeas(reply) {
  const text = reply.trim();
  const blocks = [
    ...text.matchAll(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gim),
  ];
  const candidates = blocks.length
    ? blocks.map((block) => block[1].trim())
    : [text];
  const results = candidates.flatMap((candidate) => {
    const parsed = readPastedJson(candidate);
    const list = Array.isArray(parsed)
      ? parsed
      : (["ideas", "gifts", "suggestions"]
          .map((key) => parsed?.[key])
          .find(Array.isArray) ?? [parsed]);
    return list.map((idea) => {
      if (!isRecord(idea)) return idea;
      return Object.fromEntries(
        ideaFields.map((field) => {
          const value = idea[field];
          if (field === "title" || field === "description")
            return [field, value];
          if (
            Array.isArray(value) &&
            value.every(
              (part) => typeof part === "string" || typeof part === "number",
            )
          ) {
            return [field, value.join(", ")];
          }
          if (typeof value === "number") return [field, String(value)];
          return [field, value ?? ""];
        }),
      );
    });
  });
  return parseIdeas(JSON.stringify(results));
}

function readPastedJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    // Some chat clients copy just the array's contents, one object per item.
  }
  try {
    return JSON.parse("[" + text.replace(/,\s*$/, "") + "]");
  } catch {
    // Try complete lines of JSON or one JSON payload surrounded by chat prose.
  }
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  try {
    return lines.map((line) => JSON.parse(line));
  } catch {
    const start = text.search(/[\[{]/);
    if (start < 0) throw new Error("No JSON found.");
    const last = Math.max(text.lastIndexOf("]"), text.lastIndexOf("}"));
    const payload = text.slice(start, last + 1);
    if (/^[,:[{]/.test(text.slice(last + 1).trim()))
      throw new Error("Incomplete response.");
    try {
      return JSON.parse(payload);
    } catch {
      return JSON.parse("[" + payload + "]");
    }
  }
}

function copyPrompt(extra = "") {
  modal(
    "Review AI prompt",
    area("Prompt to send", "copy", promptText(extra)),
    () => {
      navigator.clipboard?.writeText(val("copy")).then(
        () => {
          $("modal").close();
        },
        () => {
          $("copy").select();
        },
      );
      $("copy").select();
      return false;
    },
    "Copy prompt",
  );
  $("confirm").insertAdjacentHTML(
    "beforebegin",
    btn(
      "Paste AI response",
      "$('modal').close();pasteAIResponse()",
      "secondary",
    ),
  );
}

function pasteAIResponse() {
  modal(
    "Paste AI response",
    area("AI response", "pastedResponse") +
      '<p class="muted">Paste the reply from ChatGPT or another AI. Import the JSON list to review ideas individually, or save a plain-text reply as one idea.</p><p id="pasteResponseStatus" role="status"></p>',
    () => {
      const reply = val("pastedResponse").trim();
      try {
        ideas = parsePastedIdeas(reply);
      } catch {
        $("pasteResponseStatus").textContent =
          "Couldn’t read an idea list. Paste the JSON reply or choose Save as one idea.";
        return false;
      }
      requestNumber++;
      aiExpanded = true;
      $("modal").close();
      render();
      return false;
    },
    "Import ideas",
  );
  $("confirm").insertAdjacentHTML(
    "beforebegin",
    btn("Save as one idea", "savePastedIdea()", "secondary"),
  );
}

function savePastedIdea() {
  const description = val("pastedResponse").trim();
  if (!description) {
    $("pasteResponseStatus").textContent = "Paste an AI response first.";
    return;
  }
  $("modal").close();
  editGift(null, { description });
}

let modelOptions = [];
let modelLoadState = "";
let modelListRequest = 0;

function aiSettingsPanel() {
  const hasKey = Boolean(savedAIKey());
  const status = hasKey ? modelLoadState : "";
  const choices = hasKey ? [...modelOptions] : [];
  const current = S.settings.model;
  if (choices.length && current && !choices.some(([id]) => id === current)) {
    choices.unshift([current, current + " (current model, not listed)"]);
  }
  return `<h3>AI provider</h3><label for="provider">Provider</label>
    <select id="provider" onchange="selectAIProvider(this.value)">${opts(
      [
        ["openai", "OpenAI"],
        ["gemini", "Gemini"],
      ],
      S.settings.provider,
    )}</select>
    <label for="key">API key (saved on this device)</label>
    <input type="password" id="key" autocomplete="off" placeholder="${hasKey ? "Key saved on this device" : "Enter API key"}">
    ${
      choices.length
        ? `<label for="model">Model</label><select id="model" onchange="saveModelChoice(this.value)">${opts(choices, current)}</select>`
        : status === "Loading models…"
          ? ""
          : field("Model (manual)", "model", current)
    }
    <p role="status">${esc(status)}</p>
    <p class="muted">AI sends selected profile information to the chosen provider. Browser API calls may be blocked by provider or browser restrictions. Use a personal API key.</p>
    <div class="row">${btn("Save AI settings", "storeAISettings()")}
    ${hasKey ? btn("Clear API key", "clearAIKey()", "secondary") : ""}</div>`;
}

function selectAIProvider(provider) {
  S.settings.provider = provider;
  S.settings.model = provider === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini";
  resetModelList();
  if (save()) go("Settings");
}

function aiKeyStorageName(provider) {
  return "giftAlchemyApiKey-" + (provider === "gemini" ? "gemini" : "openai");
}

function savedAIKey(provider = S.settings.provider) {
  try {
    return localStorage.getItem(aiKeyStorageName(provider)) ?? "";
  } catch {
    return "";
  }
}

function migrateSessionAIKey() {
  if (storageError) return;
  try {
    const previous = sessionStorage.getItem("gaKey");
    if (!previous) return;
    if (!savedAIKey())
      localStorage.setItem(aiKeyStorageName(S.settings.provider), previous);
    sessionStorage.removeItem("gaKey");
  } catch {
    // Leave the previous session value available for migration on a later load.
  }
}

function resetModelList() {
  modelOptions = [];
  modelLoadState = "";
  modelListRequest++;
}

function clearAIKey() {
  try {
    localStorage.removeItem(aiKeyStorageName(S.settings.provider));
    sessionStorage.removeItem("gaKey");
    resetModelList();
    render();
  } catch {
    alert("The saved API key could not be cleared.");
  }
}

function clearAllAIKeys() {
  for (const provider of ["openai", "gemini"])
    localStorage.removeItem(aiKeyStorageName(provider));
  sessionStorage.removeItem("gaKey");
  resetModelList();
}

function saveModelChoice(model) {
  S.settings.model = model;
  save();
}

function storeAISettings() {
  const model = val("model").trim();
  if (model) S.settings.model = model;
  const key = val("key").trim();
  if (key) {
    try {
      localStorage.setItem(aiKeyStorageName(S.settings.provider), key);
    } catch {
      alert("The API key could not be saved on this device.");
      return;
    }
    $("key").value = "";
  }
  if (!save()) return;
  if (savedAIKey()) loadModels();
  else render();
}

async function getProviderModels(provider, key, signal) {
  const gemini = provider === "gemini";
  const url = new URL(
    gemini
      ? "https://generativelanguage.googleapis.com/v1beta/models"
      : "https://api.openai.com/v1/models",
  );
  const headers = gemini
    ? { "x-goog-api-key": key }
    : { Authorization: "Bearer " + key };
  const models = new Map();
  const seenTokens = new Set();
  let token;
  do {
    if (token) url.searchParams.set("pageToken", token);
    const response = await fetch(url, {
      headers,
      signal,
      cache: "no-store",
      redirect: "error",
    });
    if ([401, 403].includes(response.status))
      throw new Error("Check the API key and its model access.");
    if (response.status === 429)
      throw new Error("The provider rate limit was reached. Try again later.");
    if (!response.ok)
      throw new Error("The provider returned HTTP " + response.status + ".");
    const data = await response.json();
    const entries = gemini ? data.models : data.data;
    if (!Array.isArray(entries))
      throw new Error("The provider returned an invalid model list.");
    for (const entry of entries) {
      if (gemini) {
        if (
          typeof entry?.name !== "string" ||
          !entry.name.startsWith("models/") ||
          !Array.isArray(entry.supportedGenerationMethods) ||
          !entry.supportedGenerationMethods.includes("generateContent")
        )
          continue;
        models.set(
          entry.name.slice("models/".length),
          (typeof entry.displayName === "string" && entry.displayName) ||
            entry.name.slice("models/".length),
        );
      } else {
        const id = entry?.id;
        // The OpenAI list does not include endpoint capability metadata.
        if (
          typeof id === "string" &&
          /^(?:gpt-[345]|o[134](?:-|$))/i.test(id) &&
          !/audio|realtime|transcri|tts|search|codex|pro(?:-|$)|image|deep-research/i.test(
            id,
          )
        )
          models.set(id, id);
      }
    }
    token =
      gemini && typeof data.nextPageToken === "string"
        ? data.nextPageToken
        : "";
    if (token && seenTokens.has(token))
      throw new Error("The provider returned a repeated model page.");
    seenTokens.add(token);
  } while (token);
  return [...models].sort((a, b) => a[1].localeCompare(b[1], "en-GB"));
}

async function loadModels() {
  const request = ++modelListRequest;
  const provider = S.settings.provider;
  const key = savedAIKey();
  if (!key) return;
  modelOptions = [];
  modelLoadState = "Loading models…";
  if (page === "Settings") render();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const models = await getProviderModels(provider, key, controller.signal);
    if (request !== modelListRequest || key !== savedAIKey(provider)) return;
    modelOptions = models;
    modelLoadState = models.length
      ? "Choose an available model."
      : "No compatible models were listed. Enter a model manually.";
  } catch (error) {
    if (request !== modelListRequest || key !== savedAIKey(provider)) return;
    const message =
      error.name === "AbortError"
        ? "The request timed out."
        : error instanceof TypeError
          ? "Could not connect to the provider."
          : error.message;
    modelLoadState =
      "Could not load models. " + message + " You can enter a model manually.";
  } finally {
    clearTimeout(timer);
    if (request === modelListRequest && page === "Settings") render();
  }
}

async function generate(extra = "") {
  const key = savedAIKey();
  if (!key) return copyPrompt(extra);
  modal(
    "Review before sending",
    area(
      "Prompt sent to " +
        (S.settings.provider === "gemini" ? "Gemini" : "OpenAI"),
      "sendPrompt",
      promptText(extra),
    ),
    () => {
      const text = val("sendPrompt");
      $("modal").close();
      requestIdeas(text);
      return false;
    },
    "Send to provider",
  );
}

async function requestIdeas(text) {
  const request = ++requestNumber;
  const context = combinationKey();
  const gemini = S.settings.provider === "gemini";
  const model = S.settings.model;
  const url = gemini
    ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    : "https://api.openai.com/v1/chat/completions";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  let message = "Generating ideas…";
  const status = () => {
    if (
      request === requestNumber &&
      context === combinationKey() &&
      $("aiStatus")
    )
      $("aiStatus").textContent = message;
  };
  setTimeout(status, 0);
  try {
    const key = savedAIKey();
    const response = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      headers: gemini
        ? { "Content-Type": "application/json", "x-goog-api-key": key }
        : {
            "Content-Type": "application/json",
            Authorization: "Bearer " + key,
          },
      body: JSON.stringify(
        gemini
          ? {
              contents: [{ parts: [{ text }] }],
              generationConfig: { responseMimeType: "application/json" },
            }
          : { model, messages: [{ role: "user", content: text }] },
      ),
    });
    if ([401, 403].includes(response.status))
      throw new Error(
        "Authentication failed. Check the API key and model access.",
      );
    if (response.status === 429)
      throw new Error(
        "Provider limit reached. Check quota or try again later.",
      );
    if (!response.ok)
      throw new Error(
        "Provider request failed (HTTP " + response.status + ").",
      );
    const result = await response.json();
    const raw = gemini
      ? result.candidates?.[0]?.content?.parts
          ?.map((part) => part.text)
          .join("")
      : result.choices?.[0]?.message?.content;
    if (typeof raw !== "string")
      throw new Error("The provider returned no suggestions.");
    const next = parseIdeas(raw);
    if (request === requestNumber && context === combinationKey()) {
      ideas = next;
      if (page === "Discover") render();
    }
    message = "Ideas ready.";
  } catch (error) {
    message =
      error.name === "AbortError"
        ? "The request timed out."
        : error instanceof SyntaxError
          ? "The provider returned invalid JSON."
          : error instanceof TypeError
            ? "Could not reach the provider. Check your connection or use Copy AI prompt."
            : error.message;
  } finally {
    clearTimeout(timeout);
    status();
  }
}

function develop(index) {
  const action = prompt(
    "How should this idea change?",
    "Make it more personal",
  );
  if (action?.trim())
    generate(
      "Develop this idea: " + JSON.stringify(ideas[index]) + " " + action,
    );
}

function rejectIdea(index) {
  const idea = ideas[index];
  const reasons = [
    "Already owns something similar",
    "Too expensive",
    "Too much effort",
    "Not their taste",
    "Too generic",
    "Too much clutter",
    "Previously given",
    "Other",
  ];
  modal(
    "Reject suggestion",
    `<label for="reason">Reason (optional)</label>${select("reason", [["", "No reason"], ...reasons.map((r) => [r, r])])}
    <label class="inline-check"><input type="checkbox" id="permanent"> Remember for future occasions</label>`,
    () => {
      S.feedback.push({
        person,
        occasion,
        idea: idea.title,
        reason: val("reason"),
        permanent: $("permanent").checked,
      });
    },
    "Reject",
    () => dismissIdea(idea),
  );
}

function saveIdea(index) {
  const idea = ideas[index];
  editGift(null, idea, { afterSave: () => dismissIdea(idea) });
}

function dismissIdea(idea) {
  ideas = ideas.filter((item) => item !== idea);
  aiExpanded = true;
  render();
}

function aiPanel() {
  return `<details class="panel" ${ideas.length || aiExpanded ? "open" : ""}><summary onclick="aiExpanded=!this.parentElement.open">AI inspiration</summary>
    <label>Creativity (1–5) <input type="range" min="1" max="5" value="${S.settings.creativity}" onchange="S.settings.creativity=+this.value;save()"></label>
    <label>Effort (1–5) <input type="range" min="1" max="5" value="${S.settings.effort}" onchange="S.settings.effort=+this.value;save()"></label>
    <label>Giver constraints and budget <textarea oninput="giverConstraints=this.value">${esc(giverConstraints)}</textarea></label>
    <label class="inline-check"><input type="checkbox" ${shareNotes ? "checked" : ""} onchange="shareNotes=this.checked"> Include profile observations and card notes</label>
    <div class="row">${btn("Generate ideas", "generate()")}${btn("Copy AI prompt", "copyPrompt()", "secondary")}${btn("Paste AI response", "pasteAIResponse()", "secondary")}</div>
    <div id="aiStatus" role="status"></div>
    ${ideas
      .map((idea, index) =>
        panel(`<h3>${esc(idea.title)}</h3>${ideaFields
          .slice(1)
          .filter((field) => idea[field])
          .map((field) => `<p>${esc(idea[field])}</p>`)
          .join("")}<div class="row">
      ${btn("Save", `saveIdea(${index})`)}${btn("Develop", `develop(${index})`, "secondary")}
      ${btn("Reject", `rejectIdea(${index})`, "danger")}</div>`),
      )
      .join("")}
  </details>`;
}
