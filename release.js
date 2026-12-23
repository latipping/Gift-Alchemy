function parseProfileDate(value) {
  const match = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(value.trim());
  if (!match) return "";
  const [, day, month, year] = match;
  const mm = month.padStart(2, "0");
  const dd = day.padStart(2, "0");
  const test = new Date(`${year ?? "2000"}-${mm}-${dd}T00:00:00Z`);
  if (
    Number.isNaN(test.getTime()) ||
    test.toISOString().slice(5, 10) !== mm + "-" + dd
  )
    return "";
  return `${year ?? ""}-${mm}-${dd}`;
}

function validMonthDay(value) {
  if (!value.trim() || parseProfileDate(value)) return true;
  alert("Enter a valid date as DD/MM or DD/MM/YYYY.");
  return false;
}

function displayProfileDate(value) {
  const match = /^(\d{4})?-(\d{2})-(\d{2})$/.exec(value ?? "");
  return match
    ? [match[3], match[2], match[1]].filter(Boolean).join("/")
    : (value ?? "");
}

function annualDate(value, year) {
  const suffix = value.slice(-6);
  const february = suffix === "-02-29" && new Date(year, 2, 0).getDate() !== 29;
  return year + (february ? "-02-28" : suffix);
}

function exportProfile(id) {
  const profile = S.people.find((item) => item.id === id);
  download(
    "gift-alchemy-profile.json",
    JSON.stringify(profile, null, 2),
    "application/json",
  );
}

function deletePerson(id) {
  if (
    !confirm(
      "Delete this profile and its discovery data? Existing gifts and greeting cards will keep their records.",
    )
  )
    return;
  S.people = S.people.filter((profile) => profile.id !== id);
  for (const occasion of S.occasions) {
    if (Array.isArray(occasion.recipients)) {
      occasion.recipients = occasion.recipients.filter(
        (member) => member !== id,
      );
    }
  }
  for (const group of S.groups)
    group.members = group.members.filter((member) => member !== id);
  for (const item of [...S.gifts, ...S.greetings, ...S.yearlyGifts])
    item.recipients = item.recipients.filter((member) => member !== id);
  for (const d of S.decks)
    d.cards = d.cards.filter((card) => card.owner !== id);
  for (const key of ["sessions", "combinations"]) {
    for (const context of Object.keys(S.discovery[key])) {
      if (context.startsWith(JSON.stringify([id]).slice(0, -1) + ","))
        delete S.discovery[key][context];
    }
  }
  S.discovery.saved = S.discovery.saved.filter((entry) => entry.person !== id);
  S.feedback = S.feedback.filter((entry) => entry.person !== id);
  restoreDiscovery();
  if (save()) {
    $("modal").close();
    render();
  }
}

function restoreDefaults() {
  for (const seed of SEED) {
    const d = S.decks.find((item) => item.id === seed.id);
    if (!d) {
      S.decks.push(structuredClone(seed));
      continue;
    }
    for (const original of seed.cards) {
      if (!d.cards.some((card) => card.id === original.id))
        d.cards.push(structuredClone(original));
    }
  }
  save();
  render();
}

function browse(id) {
  const d = S.decks.find((item) => item.id === id);
  modal(
    esc(d.name),
    '<label for="deckSearch">Search cards</label><input type="search" id="deckSearch"><div id="deckResults"></div>',
    () => {},
    "Done",
  );
  function results() {
    const search = val("deckSearch").trim().toLocaleLowerCase("en-GB");
    $("deckResults").innerHTML =
      d.cards
        .filter((card) =>
          [card.text, card.alt, card.owner && personName(card.owner)].some(
            (text) => text?.toLocaleLowerCase("en-GB").includes(search),
          ),
        )
        .map(
          (
            card,
          ) => `<p class="browse-card"><label class="inline-check"><input type="checkbox" name="printCard" value="${card.id}">
      ${esc([card.text, card.alt].filter(Boolean).join(" / "))}</label>
      ${btn("Edit", `$('modal').close();editCard('${id}','${card.id}')`, "secondary")}</p>`,
        )
        .join("") || "<p>No matching cards.</p>";
  }
  $("confirm").insertAdjacentHTML(
    "beforebegin",
    btn("Print checked", `printSelected('${id}')`, "secondary"),
  );
  const checked = new Set();
  $("deckResults").onchange = (event) => {
    if (event.target.checked) checked.add(event.target.value);
    else checked.delete(event.target.value);
  };
  $("deckSearch").oninput = () => {
    results();
    document.querySelectorAll("[name=printCard]").forEach((input) => {
      input.checked = checked.has(input.value);
    });
  };
  $("deckResults").printSelection = checked;
  results();
}

function printSelected(id) {
  const selectedCards = [...$("deckResults").printSelection];
  if (!selectedCards.length) return alert("Check at least one card to print.");
  $("modal").close();
  printDecks(id, selectedCards);
}

function printDecks(id, selectedCards) {
  const targets = alphabetical([...S.people, ...S.groups]);
  modal(
    "Print discovery cards",
    field("Card width (mm)", "printWidth", 62, "number") +
      field("Card height (mm)", "printHeight", 51, "number") +
      `<label for="printRecipient">Recipient cards</label>${select("printRecipient", [["", "Global cards only"], ...targets.map((p) => [p.id, p.name])], person)}
    <label class="inline-check"><input id="printRelevant" type="checkbox"> Only positively rated cards</label>
    <label class="inline-check"><input id="printBacks" type="checkbox" checked> Colour backs for long-edge duplex</label>`,
    () => {
      const width = Number(val("printWidth"));
      const height = Number(val("printHeight"));
      const positive = $("printRelevant").checked;
      const recipient = targets.find((p) => p.id === val("printRecipient"));
      if (
        width < 25 ||
        width > 194 ||
        height < 20 ||
        height > 280 ||
        (positive && !recipient)
      ) {
        alert(
          "Use a width of 25–194 mm and height of 20–280 mm. Choose a recipient to filter by rating.",
        );
        return false;
      }
      const columns = Math.min(7, Math.floor(194 / width));
      const rows = Math.min(14, Math.floor(280 / height));
      const capacity = columns * rows;
      const ds = id ? S.decks.filter((d) => d.id === id) : S.decks;
      const pages = [];
      const printedPages = [];
      for (const d of ds) {
        const cards = d.cards.filter(
          (c) =>
            (!selectedCards || selectedCards.includes(c.id)) &&
            (!c.owner ||
              c.owner === recipient?.id ||
              recipient?.members?.includes(c.owner) ||
              selectedCards?.includes(c.id)) &&
            (!positive ||
              ["yes", "A", "B", "both", "maybe"].includes(
                recipient.ratings?.[c.id],
              )),
        );
        for (let offset = 0; offset < cards.length; offset += capacity) {
          const chunk = cards.slice(offset, offset + capacity);
          const sheet = { deck: d, cards: chunk, columns, width, height };
          printedPages.push(sheet);
          const style = `--columns:${columns};--width:${width}mm;--height:${height}mm;--deck:${d.color}`;
          const cells = chunk.map(
            (c) =>
              `<div class="pc ${c.alt ? "pair-print" : ""}">${
                c.alt
                  ? `<p>${esc(c.text)}</p><p class="rot">${esc(c.alt)}</p>`
                  : `<small>${esc(d.name)}</small><p>${esc(c.text)}</p>`
              }</div>`,
          );
          pages.push(
            `<div class="sheet" style="${style}">${cells.join("")}</div>`,
          );
          if ($("printBacks").checked) {
            printedPages.push({ ...sheet, back: true });
            const backs = chunk.map((_, index) => {
              const column = columns - (index % columns);
              const row = Math.floor(index / columns) + 1;
              return `<div class="pc print-back" style="grid-column:${column};grid-row:${row}"></div>`;
            });
            pages.push(
              `<div class="sheet" style="${style}">${backs.join("")}</div>`,
            );
          }
        }
      }
      if (!pages.length) {
        alert("No cards match these print options.");
        return false;
      }
      openPrintPreview(
        "Discovery cards",
        pages.join(""),
        printedPages,
        "Print at actual size on A4. For colour backs, choose long-edge double-sided printing. If Print doesn’t open, download the PDF and print it from Files.",
      );
      return false;
    },
    "Preview",
  );
}

async function restore(file) {
  if (!file) return;
  try {
    const next = migrateState(JSON.parse(await file.text()));
    const count = `${next.people.length} people, ${next.gifts.length} gifts and ${next.greetings.length} greeting cards`;
    if (
      !confirm(
        "Replace the current local data with this backup (" +
          count +
          ")? Export a backup first if you need the current data.",
      )
    )
      return;
    writeState(next);
    if (next.settings.provider !== S.settings.provider) resetModelList();
    S = next;
    storageError = "";
    restoreDiscovery();
    render();
  } catch (error) {
    alert("Backup could not be restored. " + error.message);
  }
}

function exportOriginal() {
  download(
    "gift-alchemy-original.json",
    localStorage.getItem(STORAGE_KEY) ?? "",
    "application/json",
  );
}

function clearLocalData() {
  if (
    !confirm(
      "Delete all Gift Alchemy data stored in this browser? Export a backup first if you need it.",
    )
  )
    return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    clearAllAIKeys();
    S = migrateState(emptyState());
    storageError = "";
    restoreDiscovery();
    render();
  } catch {
    alert("Stored data could not be deleted.");
  }
}

function trackBottomNavigation() {
  const nav = $("nav");
  const root = document.documentElement;
  function measureNavigation() {
    const height = Math.ceil(nav.getBoundingClientRect().height);
    if (height) root.style.setProperty("--navigation-height", height + "px");
  }
  measureNavigation();
  if ("ResizeObserver" in window)
    new ResizeObserver(measureNavigation).observe(nav);

  const viewport = window.visualViewport;
  if (!viewport) return;
  let offset = 0;
  function alignNavigation() {
    // The browser can shrink the visible viewport while the fixed nav still
    // sits at the bottom of the layout viewport.
    const layoutBottom =
      nav.getBoundingClientRect().bottom +
      parseFloat(getComputedStyle(nav).bottom);
    const visibleBottom = viewport.offsetTop + viewport.height;
    const next =
      viewport.scale === 1
        ? Math.max(0, Math.ceil(layoutBottom - visibleBottom))
        : 0;
    if (next === offset) return;
    offset = next;
    root.style.setProperty("--navigation-offset", offset + "px");
  }
  viewport.addEventListener("resize", alignNavigation);
  viewport.addEventListener("scroll", alignNavigation);
  alignNavigation();
}

function initialise() {
  migrateSessionAIKey();
  restoreDiscovery();
  render();
  trackBottomNavigation();
  if ("serviceWorker" in navigator && window.isSecureContext) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || $("appUpdate") || $("refreshNow")?.disabled) return;
      const notice = document.createElement("button");
      notice.id = "appUpdate";
      notice.textContent = "Update ready · reload";
      notice.onclick = () => location.reload();
      document.querySelector("header").append(notice);
    });
    navigator.serviceWorker
      .register("./sw.js")
      .then((registration) => {
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible")
            registration.update().catch(() => {});
        });
      })
      .catch((error) => {
        console.warn("Gift Alchemy offline setup failed:", error.message);
      });
  }
}

// A manual check never reloads a tab or clears the user's offline data.
document.addEventListener("click", async (event) => {
  const button = event.target.closest?.("#refreshNow");
  if (!button || button.disabled) return;
  const status = document.getElementById("appUpdateStatus");
  if (!/^https?:$/.test(location.protocol)) {
    status.textContent = "Open the hosted app to check for updates.";
    return;
  }
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 20000);
  button.disabled = true;
  status.textContent = "Checking for updates…";
  try {
    const current = document.querySelector('meta[name="gift-version"]').content;
    async function readVersion(token) {
      const url = new URL("./", location.href);
      url.searchParams.set("app-check", token);
      const response = await fetch(url, {
        cache: "no-store",
        redirect: "error",
        mode: "same-origin",
        signal: controller.signal,
      });
      if (!response.ok) throw Error("App unavailable");
      const text = await response.text();
      const version = text.match(
        /<meta name="gift-version" content="(\d+\.\d+(?:\.\d+)?)"/,
      )?.[1];
      if (!version) throw Error("Unrecognised release");
      return version;
    }
    const latest = await readVersion(String(Date.now()));
    if (latest === current) {
      status.textContent = "Up to date · v" + current;
      return;
    }
    if (latest.localeCompare(current, "en", { numeric: true }) < 0) {
      status.textContent = "This copy is newer than the hosted version.";
      return;
    }
    if (!button.isConnected) return;
    if (navigator.serviceWorker?.controller) {
      status.textContent = "Preparing v" + latest + "…";
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration.installing && !registration.waiting)
        await registration.update();
      // A download can fail after update() resolves. Check the active offline copy as well.
      while (
        registration.installing ||
        registration.waiting ||
        registration.active?.state === "activating"
      ) {
        if (controller.signal.aborted) throw Error("Timed out");
        if (!button.isConnected) return;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if ((await readVersion("installed")) !== latest) {
        status.textContent = "The update isn’t ready yet. Try again shortly.";
        return;
      }
    }
    if (!button.isConnected || controller.signal.aborted) return;
    status.textContent =
      "Version " +
      latest +
      " is available. Save any changes before opening it. ";
    const open = document.createElement("button");
    open.type = "button";
    open.className = button.className;
    open.textContent = "Open update";
    open.onclick = async () => {
      if (storageError) {
        status.textContent =
          "Save or back up your changes before opening the update.";
        return;
      }
      if (open.isConnected) location.reload();
    };
    status.append(open);
  } catch {
    status.textContent =
      "Couldn’t check for updates. Check your connection and try again.";
  } finally {
    clearTimeout(deadline);
    button.disabled = false;
  }
});

initialise();
