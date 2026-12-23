const test = require("node:test");
const assert = require("node:assert/strict");
const { readFile, stat } = require("node:fs/promises");
const { createServer } = require("node:http");
const { resolve, extname, join, sep } = require("node:path");
const { chromium } = require("playwright");

const root = resolve(__dirname, "..");
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

test("release workflows at a GitHub Pages project subpath", async () => {
  let newerWorker = false;
  const server = createServer(async (req, res) => {
    try {
      const relative = new URL(req.url, "http://localhost").pathname.replace(
        /^\/Gift-Alchemy\//,
        "",
      );
      const path = resolve(root, relative || "index.html");
      if (!path.startsWith(root + sep)) throw new Error("Invalid path");
      let body = await readFile(path);
      if (path.endsWith("/sw.js") && newerWorker) {
        body = Buffer.from(
          body.toString().replace("shell-v72", "shell-browser-test-update"),
        );
      }
      res.writeHead(200, {
        "Content-Type": mime[extname(path)],
        "Cache-Control": "no-store",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  const url = "http://127.0.0.1:" + server.address().port + "/Gift-Alchemy/";
  const errors = [];
  let page = await context.newPage();
  context.setDefaultTimeout(6500);
  function watch() {
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("dialog", (dialog) => dialog.accept());
  }
  watch();
  const nav = async (label) => {
    await page
      .locator("nav")
      .getByRole("button", { name: new RegExp(label) })
      .click();
    const layout = await page.locator("main").evaluate((main) => ({
      spacing: getComputedStyle(main).rowGap,
      buttonsFit: [...main.querySelectorAll("button")]
        .filter((button) => button.checkVisibility())
        .every((button) => button.getBoundingClientRect().height >= 44),
      pageFits: document.documentElement.scrollWidth <= innerWidth,
    }));
    assert.deepEqual(
      layout,
      { spacing: "16px", buttonsFit: true, pageFits: true },
      label,
    );
  };
  const btn = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const modalBtn = (name) =>
    page.locator("dialog").getByRole("button", { name, exact: true }).click();
  const controlGaps = (group) =>
    group.evaluate((container) => {
      const style = getComputedStyle(container);
      const expected = parseFloat(style.getPropertyValue("--control-gap"));
      const boxes = [...container.children]
        .filter((element) => element.checkVisibility())
        .map((element) => element.getBoundingClientRect());
      return {
        spaced:
          boxes.length > 1 &&
          parseFloat(style.gap) === expected &&
          boxes.slice(1).every((box, index) => {
            const previous = boxes[index];
            return (
              box.left - previous.right >= expected - 0.5 ||
              box.top - previous.bottom >= expected - 0.5
            );
          }),
        wraps: boxes.some(
          (box, index) => index > 0 && box.left <= boxes[index - 1].left,
        ),
      };
    });
  const compactPanels = (panels) =>
    panels.evaluateAll((items) =>
      items.map((panel) => {
        const summary = panel.querySelector("summary");
        const height = panel.getBoundingClientRect().height;
        const style = getComputedStyle(summary);
        return [
          summary.textContent.trim(),
          !panel.open &&
            height >= 44 &&
            height <= 52 &&
            style.paddingBlockStart === style.paddingBlockEnd,
        ];
      }),
    );
  const sectionGap = (container, before, after) =>
    page
      .locator(container)
      .evaluate(
        (root, { before, after }) =>
          root.querySelector(after).getBoundingClientRect().top -
          root.querySelector(before).getBoundingClientRect().bottom,
        { before, after },
      );
  const fill = (id, value) => page.locator("#" + id).fill(value);
  const snapshot = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("giftAlchemyV1")));
  try {
    await page.goto(url);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page
      .locator("header")
      .getByRole("heading", { name: "Your gifting space", level: 1 })
      .waitFor();
    assert.equal(await page.locator("main > h2").count(), 0);
    assert.ok((await controlGaps(page.locator("#nav"))).spaced);
    assert.ok((await controlGaps(page.locator("main .grid"))).spaced);
    const forthcoming = page
      .locator("main summary")
      .filter({ hasText: "Forthcoming occasions" });
    assert.equal(await page.locator("main .event-actions").isVisible(), false);
    assert.deepEqual(await compactPanels(page.locator("main details.panel")), [
      ["Forthcoming occasions", true],
    ]);
    await forthcoming.click();
    assert.ok((await controlGaps(page.locator("main .event-actions"))).spaced);
    await forthcoming.click();
    assert.deepEqual(
      await page.evaluate(() => SEED.map((deck) => deck.cards.length)),
      [134, 20, 110, 69, 27],
    );
    await page.evaluate(() => {
      const legacy = emptyState();

      legacy.decks.push({
        id: "d5",
        name: "Wrapping ideas",
        color: "#f5e8b6",
        cards: [{ id: "legacy-wrap", text: "Custom wrapping card", alt: "" }],
      });
      legacy.legacyDecks = [
        {
          ...legacy.decks[0],
          cards: [{ id: "d0c0", text: "Original interest", alt: "" }],
        },
      ];
      legacy.decks[0].cards = [
        { id: "d0-new-example", text: "Redesigned interest", alt: "" },
        {
          id: "custom-interest",
          text: "My custom interest",
          alt: "",
          parent: "d0c0",
        },
      ];
      legacy.discovery = {
        sessions: {
          previous: { ids: ["d0-new-example"], pos: 0, history: [] },
        },
        combinations: {
          previous: {
            cards: {
              d0: { id: "d0-new-example", text: "Redesigned interest" },
            },
            locks: { d0: true },
            enabled: {},
          },
        },
      };
      legacy.people.push({
        id: "legacy-person",
        name: "Legacy Example",
        notes: "Enjoys days out with family",
        ratings: { d0c0: "yes", "d0-new-example": "maybe" },
      });
      const profile = legacy.people[0];
      legacy.people.push({
        id: "legacy-other",
        name: "Second example",
        ratings: {},
      });
      legacy.decks.push({
        id: "profile-fixture",
        name: "Profile fixture",
        color: "#dcd0eb",
        cards: [
          {
            id: "fixture-a",
            text: "Chosen first option",
            alt: "Unchosen second option",
          },
          {
            id: "fixture-b",
            text: "Unchosen first option",
            alt: "Chosen second option",
          },
          {
            id: "fixture-both",
            text: "Flexible first",
            alt: "Flexible second",
          },
          { id: "fixture-no", text: "Discarded card" },
          { id: "fixture-unknown", text: "Unanswered preference" },
          { id: "fixture-maybe", text: "Tentative interest" },
          { id: "fixture-exclude", text: "Hard exclusion" },
          {
            id: "fixture-private",
            text: "Personal card",
            owner: "legacy-other",
          },
        ],
      });
      Object.assign(profile.ratings, {
        "fixture-a": "A",
        "fixture-b": "B",
        "fixture-both": "both",
        "fixture-no": "no",
        "fixture-unknown": "unknown",
        "fixture-maybe": "maybe",
        "fixture-exclude": "exclude",
      });
      profile.details = { "fixture-b": "Preference note" };
      localStorage.setItem("giftAlchemyV1", JSON.stringify(legacy));
    });
    await page.reload();
    assert.deepEqual(
      await page.evaluate(() => [
        S.schemaVersion,
        S.people[0].ratings.d0c0,
        S.legacyDecks[0].cards[0].text,
        S.decks[0].cards.some((card) => card.id === "custom-interest"),
        S.decks[0].cards.find((card) => card.id === "d0c0").text,
        S.discovery.sessions.previous,
        S.discovery.combinations.previous.locks.d0,
      ]),
      [
        4,
        "yes",
        "Redesigned interest",
        true,
        "Original interest",
        undefined,
        undefined,
      ],
    );
    assert.equal((await snapshot()).schemaVersion, 4);
    assert.deepEqual(
      await page.evaluate(() => {
        const existing = emptyState();
        delete existing.decks[2].cards.find((card) => card.id === "d2c105")
          .parent;
        existing.decks[3].cards.find((card) => card.id === "d3c1").parent = "";
        const loaded = migrateState(existing);
        return [
          loaded.decks[2].cards.find((card) => card.id === "d2c105").parent,
          loaded.decks[3].cards.find((card) => card.id === "d3c1").parent,
        ];
      }),
      ["d2c0", ""],
    );
    assert.deepEqual(
      await page.evaluate(() => [
        S.decks.some((deck) => deck.id === "d5"),
        S.retiredWrappingDeck.cards[0].text,
      ]),
      [false, "Custom wrapping card"],
    );
    await nav("People");
    await btn("Profile");
    await page.getByRole("heading", { name: "Legacy Example" }).waitFor();
    const originalInterest = page.getByText("Original interest", {
      exact: true,
    });
    const giftingNote = page.getByText("Enjoys days out with family", {
      exact: true,
    });
    const confirmedSummary = page
      .locator("summary")
      .getByText("Confirmed interests and preferences", { exact: true });
    const notesSummary = page
      .locator("summary")
      .getByText("Notes for gifting", { exact: true });
    await originalInterest.waitFor();
    await giftingNote.waitFor();
    await confirmedSummary.click();
    await originalInterest.waitFor({ state: "hidden" });
    assert.equal(await giftingNote.isVisible(), true);
    await notesSummary.click();
    await giftingNote.waitFor({ state: "hidden" });
    await confirmedSummary.click();
    await originalInterest.waitFor();
    assert.equal(await giftingNote.isVisible(), false);
    await page.getByText("Previous deck answers", { exact: true }).click();
    await page.getByText("Redesigned interest", { exact: true }).waitFor();
    for (const selected of [
      "Chosen first option",
      "Chosen second option",
      "Flexible first or Flexible second",
      "Preference note",
    ]) {
      await page.getByText(selected, { exact: true }).waitFor();
    }
    for (const hidden of [
      "Discarded card",
      "Unanswered preference",
      "Unchosen first option",
      "Unchosen second option",
    ]) {
      assert.equal(await page.getByText(hidden, { exact: true }).count(), 0);
    }
    assert.equal(
      await page.getByText("Tentative interest", { exact: true }).isVisible(),
      false,
    );
    assert.equal(
      await page.getByText("Hard exclusion", { exact: true }).isVisible(),
      false,
    );
    await page.getByText("Possible interests", { exact: true }).click();
    await page.getByText("Tentative interest", { exact: true }).waitFor();
    await page
      .getByText("Things they own or would avoid", { exact: true })
      .click();
    await page.getByText("Hard exclusion", { exact: true }).waitFor();
    const profileProgress = page.locator("details.panel").filter({
      has: page.locator("summary").filter({ hasText: /^Deck progress$/ }),
    });
    assert.deepEqual(await compactPanels(profileProgress), [
      ["Deck progress", true],
    ]);
    await profileProgress.locator("summary").click();
    await profileProgress
      .getByText("1/6 decks complete", { exact: true })
      .waitFor();
    await btn("+ Gift");
    assert.equal(
      await page.getByLabel("Legacy Example", { exact: true }).isChecked(),
      true,
    );
    assert.equal(await page.locator("#giftOccasion").inputValue(), "");
    const christmasOption = page
      .locator("#giftOccasion option")
      .filter({ hasText: /^Christmas/ })
      .first();
    await page
      .locator("#giftOccasion")
      .selectOption(await christmasOption.getAttribute("value"));
    assert.equal(await page.locator("#status").inputValue(), "Shortlisted");
    await page.locator("#giftOccasion").selectOption("");
    assert.equal(await page.locator("#status").inputValue(), "Idea");
    await fill("name", "Profile backlog fixture");
    await modalBtn("Save");
    const profileGift = page.getByRole("heading", {
      name: "Profile backlog fixture",
    });
    await profileGift.waitFor();
    assert.equal(
      await profileGift.evaluate(
        (heading) =>
          heading === document.activeElement && heading.closest("details").open,
      ),
      true,
    );
    const backlogGift = (await snapshot()).gifts.find(
      (gift) => gift.name === "Profile backlog fixture",
    );
    assert.equal(backlogGift.occasion, "");
    assert.equal(backlogGift.status, "Idea");
    await page
      .locator(".gift-card")
      .filter({ has: profileGift })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");
    await btn("Scan barcode");
    assert.equal(
      await page.getByLabel("Legacy Example", { exact: true }).isChecked(),
      true,
    );
    await modalBtn("Cancel");
    await btn("Back to People");
    await btn("Deck progress");
    await page.getByRole("heading", { name: "Across 2 people" }).waitFor();
    await page.getByText("1/12 decks complete", { exact: true }).waitFor();
    await page.getByText("8 cards reviewed", { exact: true }).waitFor();
    await page
      .locator("#main")
      .getByText("Second example", { exact: true })
      .click();
    const otherProgress = page
      .locator("details")
      .filter({ has: page.getByText("Second example", { exact: true }) });
    const preferences = otherProgress
      .locator("li")
      .filter({ hasText: "Gift preferences" });
    await preferences
      .getByRole("button", { name: "Start", exact: true })
      .click();
    assert.equal(await page.evaluate(() => currentDeck().id), "d1");
    assert.equal(
      await page.getByLabel("Mode", { exact: true }).inputValue(),
      "quick",
    );
    await btn("Either / both");
    await nav("People");
    await btn("Deck progress");
    await page.getByText("9 cards reviewed", { exact: true }).waitFor();

    await page.evaluate(() => localStorage.removeItem("giftAlchemyV1"));
    await page.reload();
    await nav("People");
    for (const name of ["Temporary Person", "Alex Example", "Jamie Example"]) {
      await btn("+ Person");
      await fill("name", name);
      if (name.startsWith("Alex")) {
        await fill("birthday", "29/02");
        await fill("anniversary", "12/07/2010");
      } else if (name.startsWith("Jamie")) {
        await fill("birthday", "11/08");
      }
      await modalBtn("Save");
    }
    assert.deepEqual(await page.locator("main .panel h3").allTextContents(), [
      "Alex Example",
      "Jamie Example",
      "Temporary Person",
    ]);
    await btn("+ Group");
    assert.deepEqual(
      await page
        .locator("dialog .recipient-check")
        .allTextContents()
        .then((labels) => labels.map((label) => label.trim())),
      ["Alex Example", "Jamie Example", "Temporary Person"],
    );
    await modalBtn("Cancel");
    await btn("Edit");
    await fill("rel", "Friend");
    await page
      .getByText("Use an address from Contacts", { exact: true })
      .click();
    await page.locator("#contactFile").setInputFiles({
      name: "example.vcf",
      mimeType: "text/vcard",
      buffer: Buffer.from(
        [
          "BEGIN:VCARD",
          "VERSION:3.0",
          "FN:Private fixture name",
          "item1.ADR;type=HOME:;;12 Synthetic Lane;Exampletown;;AB1 2CD;United Kingdom",
          "item2.ADR;type=WORK:;;99 Fixture Road;Other Place;;ZZ9 9ZZ;United Kingdom",
          "EMAIL:private@example.invalid",
          "END:VCARD",
          "",
        ].join("\r\n"),
      ),
    });
    const homeAddress = page.getByRole("button", {
      name: /Home.*12 Synthetic Lane/,
    });
    await homeAddress.waitFor();
    assert.ok((await controlGaps(page.locator("#contactResults"))).spaced);
    await homeAddress.click();
    const importedAddress =
      "12 Synthetic Lane\nExampletown\nAB1 2CD\nUnited Kingdom";
    assert.equal(await page.locator("#address").inputValue(), importedAddress);
    assert.equal(
      await page.locator("dialog #name").inputValue(),
      "Alex Example",
    );

    await modalBtn("Save");
    await page
      .locator(".panel")
      .filter({ hasText: "Temporary Person" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete person");
    await btn("+ Group");
    await fill("name", "Example Family");
    for (const input of await page.locator("[name=recipient]").all())
      await input.check();
    await modalBtn("Save");
    const initial = await snapshot();
    assert.equal(initial.people.length, 2);
    assert.equal(initial.people[0].relationship, "Friend");
    assert.equal(initial.people[0].address, importedAddress);
    assert.doesNotMatch(
      JSON.stringify(initial),
      /private@example\.invalid|99 Fixture Road/,
    );

    assert.equal(initial.groups[0].members.length, 2);
    assert.equal(
      await page.evaluate(
        () =>
          dateRows(2027).find(
            (row) =>
              row.name.startsWith("Alex") && row.name.endsWith("Birthday"),
          ).date,
      ),
      "2027-02-28",
    );
    assert.equal(
      await page.evaluate(
        () =>
          dateRows(2027).find((row) => row.name.endsWith("Anniversary")).date,
      ),
      "2027-07-12",
    );
    await page.clock.setFixedTime(new Date(2027, 11, 1, 12));
    await nav("Greeting cards");
    await btn("+ Add");
    await page.getByText("Occasion (optional)", { exact: true }).click();
    await page.locator("#occ").selectOption("christmas:2027");
    await modalBtn("Cancel");
    assert.equal((await snapshot()).occasions.length, 0);
    await nav("Discover");
    await page.getByLabel("Person or group").selectOption(initial.people[0].id);
    await page
      .locator("#main")
      .getByLabel("Occasion", { exact: true })
      .selectOption("christmas:2027");
    const christmas = (await snapshot()).occasions[0].id;
    assert.equal(
      await page
        .locator("#main")
        .getByLabel("Occasion", { exact: true })
        .inputValue(),
      christmas,
    );
    assert.equal((await snapshot()).occasions[0].date, "2027-12-25");
    await page
      .locator("#main")
      .getByLabel("Occasion", { exact: true })
      .selectOption("");
    await page
      .locator("#main")
      .getByLabel("Occasion", { exact: true })
      .selectOption(christmas);
    assert.equal((await snapshot()).occasions.length, 1);
    await page
      .locator("#main")
      .getByLabel("Occasion", { exact: true })
      .selectOption("");
    await nav("Home");
    await page.getByRole("button", { name: /Occasions/ }).click();
    await btn("Open plan");
    await page.getByRole("heading", { name: "Christmas 2027" }).waitFor();
    await btn("Choose recipients");
    for (const option of await page.locator("dialog [name=recipient]").all())
      await option.check();
    await modalBtn("Save");
    assert.deepEqual(
      (await snapshot()).occasions[0].recipients,
      initial.people.map((person) => person.id),
    );
    await page.getByText("Who to buy for", { exact: true }).waitFor();
    assert.ok(
      (await sectionGap(
        "main",
        "#occasionGiftPerson",
        "#occasionGiftPerson + details > summary",
      )) >= 16,
    );
    assert.equal(
      await page.getByText("No gift planned", { exact: true }).count(),
      2,
    );

    await btn("Edit occasion");
    await fill("budget", "100");
    await modalBtn("Save");
    await btn("+ Gift");
    assert.equal(await page.locator("dialog #occ").count(), 0);
    assert.equal(
      await page.locator("dialog [name=recipient]:checked").count(),
      0,
    );
    await modalBtn("Cancel");
    await page.getByText("Recipient overview", { exact: true }).click();
    await page
      .locator(".occasion-recipients li")
      .filter({ hasText: "Jamie Example" })
      .getByRole("button", { name: "+ Gift", exact: true })
      .click();
    assert.deepEqual(
      await page
        .locator("dialog [name=recipient]:checked")
        .evaluateAll((inputs) => inputs.map((input) => input.value)),
      [initial.people[1].id],
    );

    assert.equal(
      await page.locator("dialog #status").inputValue(),
      "Shortlisted",
    );
    await fill("name", "Example Christmas gift");
    await page.locator("#status").selectOption("Decided");
    await modalBtn("Save");
    await page.getByRole("heading", { name: "Decided 1" }).waitFor();
    const decided = page
      .locator(".occasion-stage")
      .filter({ hasText: "Decided" });
    assert.equal(await decided.evaluate((stage) => stage.open), false);
    assert.equal(await decided.locator(".gift-card").isVisible(), false);
    await decided.locator("summary").press("Enter");
    await decided.locator(".gift-card").waitFor();
    const occasionLayout = await page.locator("main").evaluate((main) => {
      const stage = main.querySelector(".occasion-stage");
      const actions = stage.previousElementSibling;
      const recipients = main
        .querySelector(".occasion-recipients")
        .closest(".panel");
      const card = stage.querySelector(".gift-card");
      return {
        beforeActions:
          actions.getBoundingClientRect().top -
          recipients.getBoundingClientRect().bottom,
        beforeStage:
          stage.getBoundingClientRect().top -
          actions.getBoundingClientRect().bottom,
        recipientToStatus:
          card.querySelector(".gift-meta").getBoundingClientRect().top -
          card.querySelector(".gift-recipient").getBoundingClientRect().bottom,
        actionGap: getComputedStyle(card.querySelector(".gift-actions")).gap,
      };
    });
    assert.deepEqual(occasionLayout, {
      beforeActions: 16,
      beforeStage: 16,
      recipientToStatus: 12,
      actionGap: "8px",
    });

    await page
      .locator("#occasionGiftPerson")
      .selectOption(initial.people[1].id);
    await page
      .getByRole("heading", { name: "Gifts for Jamie Example" })
      .waitFor();
    await page
      .getByRole("heading", { name: "Example Christmas gift" })
      .waitFor();
    await btn("Back to occasion plan");
    await btn("+ Gift");
    await fill("name", "Bulk stage fixture");
    await modalBtn("Save");
    await btn("Move gifts to a stage");
    assert.ok(
      (await sectionGap(
        "#modal",
        "#bulkGiftStage",
        "#bulkGiftStage + fieldset",
      )) >= 16,
    );
    await page.locator("#bulkGiftStage").selectOption("Decided");
    for (const gift of await page.locator("[name=bulkGift]").all())
      await gift.check();
    await modalBtn("Move selected");
    await page.getByRole("heading", { name: "Decided 2" }).waitFor();
    if (
      !(await page
        .locator(".occasion-stage[open] summary")
        .filter({ hasText: /^Decided/ })
        .count())
    )
      await page.getByRole("heading", { name: "Decided 2" }).click();
    await page
      .locator(".gift-card")
      .filter({ hasText: "Bulk stage fixture" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");
    const giftCard = page
      .locator(".gift-card")
      .filter({ hasText: "Example Christmas gift" });
    const buy = giftCard.getByRole("button", { name: "Buy", exact: true });
    const shoppingLinks = giftCard.locator(".gift-shopping");
    assert.equal(await shoppingLinks.isVisible(), false);
    await buy.press("Enter");
    assert.equal(await buy.getAttribute("aria-expanded"), "true");
    for (const [retailer, hostname, query] of [
      ["Google", "www.google.com", "q"],
      ["Amazon", "www.amazon.co.uk", "k"],
      ["Etsy", "www.etsy.com", "q"],
    ]) {
      const link = shoppingLinks.getByRole("link", {
        name: retailer,
        exact: true,
      });
      await link.waitFor();
      const address = new URL(await link.getAttribute("href"));
      assert.equal(address.hostname, hostname);
      assert.match(address.searchParams.get(query), /^Example Christmas gift/);
    }
    await buy.click();
    assert.equal(await buy.getAttribute("aria-expanded"), "false");
    assert.equal(await shoppingLinks.isVisible(), false);
    await giftCard
      .getByRole("button", { name: "Record purchase", exact: true })
      .click();
    await page.getByLabel("Shop", { exact: true }).selectOption("new");
    await fill("giftShopName", "Example shop");
    await modalBtn("Save purchase");
    assert.equal((await snapshot()).gifts[0].supplier, "Example shop");
    await page.getByRole("heading", { name: "Ordered / making 1" }).waitFor();
    if (
      !(await page
        .locator(".occasion-stage[open] summary")
        .filter({ hasText: /^Ordered \/ making/ })
        .count())
    )
      await page.getByRole("heading", { name: "Ordered / making 1" }).click();
    await page.getByText("Recipient overview", { exact: true }).click();
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 812 });
      const actionsFit = await page
        .locator(".occasion-recipients li")
        .evaluateAll((rows) =>
          rows.every((row) => {
            const [add, scan] = [
              ...row.querySelectorAll(".gift-entry-actions button"),
            ].map((button) => button.getBoundingClientRect());
            return (
              add.top === scan.top &&
              add.right < scan.left &&
              scan.right <= row.getBoundingClientRect().right
            );
          }),
        );
      assert.equal(actionsFit, true);
    }
    await page
      .locator(".occasion-recipients li")
      .filter({ hasText: "Jamie Example" })
      .getByText("1 bought or made", { exact: true })
      .waitFor();

    assert.equal(await page.evaluate(() => giftPhase(S.gifts[0])), "history");
    assert.equal((await snapshot()).gifts[0].occasion, christmas);
    await btn("Edit");
    await page.locator("#status").selectOption("Shortlisted");
    await modalBtn("Save");
    await page.getByRole("heading", { name: "Shortlisted 1" }).waitFor();
    if (
      !(await page
        .locator(".occasion-stage[open] summary")
        .filter({ hasText: /^Shortlisted/ })
        .count())
    )
      await page.getByRole("heading", { name: "Shortlisted 1" }).click();
    await btn("Edit");
    await modalBtn("Delete");
    await page.evaluate(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        window.cameraRequests = (window.cameraRequests ?? 0) + 1;
        throw new DOMException("Synthetic camera denial", "NotAllowedError");
      };
    });
    await page.getByText("Recipient overview", { exact: true }).click();
    const jamieRow = page
      .locator(".occasion-recipients li")
      .filter({ hasText: "Jamie Example" });
    await jamieRow
      .getByRole("button", { name: "Scan barcode", exact: true })
      .click();
    assert.equal(
      await page.getByLabel("Jamie Example", { exact: true }).isChecked(),
      true,
    );
    await page
      .getByText(
        "Camera unavailable. You can enter the barcode number manually.",
      )
      .waitFor();
    assert.equal(await page.evaluate(() => window.cameraRequests), 1);
    await modalBtn("Cancel");
    await page
      .getByRole("button", { name: "Scan barcode", exact: true })
      .first()
      .click();
    await page.getByRole("heading", { name: "Record a bought gift" }).waitFor();
    const decoded = await page.evaluate(() => {
      const code = "4006381333931";
      const left = [
        "3211",
        "2221",
        "2122",
        "1411",
        "1132",
        "1231",
        "1114",
        "1312",
        "1213",
        "3112",
      ];
      const parity = "LGLLGG";
      const runs = [20, 1, 1, 1];
      for (let i = 1; i <= 6; i++) {
        const widths = [...left[Number(code[i])]];
        runs.push(
          ...(parity[i - 1] === "G" ? widths.reverse() : widths).map(Number),
        );
      }
      runs.push(1, 1, 1, 1, 1);
      for (const n of code.slice(7))
        runs.push(...[...left[Number(n)]].map(Number));
      runs.push(1, 1, 1, 20);
      const scan = Uint8Array.from(
        runs.flatMap((width, i) => Array(width * 4).fill(i % 2 ? 20 : 235)),
      );
      return [decodeBarcodeRow(scan), decodeBarcodeRow(scan.reverse())];
    });
    assert.deepEqual(decoded, ["4006381333931", "4006381333931"]);
    await page.route(
      "https://world.openproductsfacts.org/api/v2/product/4006381333931?*",
      (route) =>
        route.fulfill({
          json: { product: { product_name: "Matched fixture product" } },
        }),
    );
    await page.route(
      "https://world.openfoodfacts.org/api/v2/product/4006381333931?*",
      (route) => route.fulfill({ status: 404, json: { status: 0 } }),
    );
    await page.evaluate(() => {
      window.open = (...args) => {
        window.barcodeWebSearch = args;
      };
    });
    await modalBtn("Search web");
    await page
      .getByText("Scan or enter the barcode number first.", { exact: true })
      .waitFor();
    assert.equal(await page.evaluate(() => window.barcodeWebSearch), undefined);
    await fill("purchaseBarcode", decoded[0]);
    await modalBtn("Search web");
    assert.deepEqual(await page.evaluate(() => window.barcodeWebSearch), [
      "https://www.google.com/search?q=%224006381333931%22",
      "_blank",
      "noopener,noreferrer",
    ]);
    await page
      .locator("dialog")
      .getByRole("button", { name: "Look up barcode" })
      .click();
    await page
      .getByText(/Matched fixture product · Open Products Facts/)
      .waitFor();
    assert.equal(
      await page.locator("#purchaseName").inputValue(),
      "Matched fixture product",
    );
    assert.equal(await page.locator("#purchasePrice").inputValue(), "");
    assert.equal(await page.locator("#giftShop").inputValue(), "");
    await fill("purchaseName", "Barcode fixture gift");
    await fill("purchasePrice", "18.50");
    await page.getByLabel("Shop", { exact: true }).selectOption("new");
    await fill("giftShopName", "Example shop");
    await fill("clothingSize", "UK 12");
    await fill("productCode", "SKU-012");
    const png = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 15;
      canvas.getContext("2d").fillRect(0, 0, 15, 15);
      return canvas.toDataURL().split(",")[1];
    });
    const syntheticPhoto = {
      name: "fixture.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    };
    await page.locator("#giftPhotoInput").setInputFiles(syntheticPhoto);
    await page.getByText("Photo ready to save.").waitFor();
    assert.ok(
      (await sectionGap("#modal", "#purchaseName", ".gift-recipient-fields")) >=
        16,
    );
    assert.ok(
      (await sectionGap("#modal", "#giftPhotoPreview", "#removeGiftPhoto")) >=
        8,
    );
    await page.locator("dialog [name=recipient]").first().check();
    await modalBtn("Save");
    const purchase = (await snapshot()).gifts.find(
      (gift) => gift.name === "Barcode fixture gift",
    );
    assert.deepEqual(
      [
        purchase.barcode,
        purchase.recipients,
        purchase.occasion,
        purchase.status,
        purchase.actual,
        purchase.supplier,
        purchase.clothingSize,
        purchase.productCode,
      ],
      [
        "4006381333931",
        [initial.people[0].id],
        christmas,
        "Received / made",
        "18.50",
        "Example shop",
        "UK 12",
        "SKU-012",
      ],
    );
    await page.getByRole("heading", { name: "Received / made 1" }).click();
    await page
      .locator(".gift-card")
      .filter({ hasText: "Barcode fixture gift" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    assert.equal(
      await page.locator("#giftBarcode").inputValue(),
      "4006381333931",
    );
    assert.equal(
      await page.locator("#giftShop option:checked").textContent(),
      "Example shop",
    );
    assert.equal(await page.locator("#clothingSize").inputValue(), "UK 12");
    assert.equal(await page.locator("#productCode").inputValue(), "SKU-012");
    assert.equal(
      await page.locator("#giftPhotoPreview").getAttribute("src"),
      purchase.photo,
    );
    assert.ok(
      (await sectionGap("#modal", "#name", ".gift-recipient-fields")) >= 16,
    );
    assert.ok(
      (await sectionGap("#modal", "#giftPhotoPreview", "#removeGiftPhoto")) >=
        8,
    );
    await modalBtn("Remove photo");
    await modalBtn("Save");
    assert.equal(
      (await snapshot()).gifts.find((gift) => gift.id === purchase.id).photo,
      "",
    );
    await page
      .locator(".gift-card")
      .filter({ hasText: "Barcode fixture gift" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");

    await btn("All occasions");
    const automaticBirthday = page
      .locator(".panel")
      .filter({ hasText: "Alex Example · Birthday" });
    await automaticBirthday
      .getByRole("button", { name: "Open plan", exact: true })
      .click();
    assert.deepEqual(
      (await snapshot()).occasions.map((o) => [o.name, o.date]),
      [
        ["Christmas 2027", "2027-12-25"],
        ["Alex Example · Birthday", "2028-02-29"],
      ],
    );
    assert.equal(
      await page
        .locator("#occasionGiftPerson option")
        .filter({ hasText: "Alex Example" })
        .count(),
      1,
    );
    await btn("+ Gift");
    assert.equal(
      await page.locator("[name=recipient]").first().isChecked(),
      true,
    );
    assert.equal(
      await page.locator("[name=recipient]").last().isChecked(),
      false,
    );
    await modalBtn("Cancel");
    await nav("Discover");
    await page.getByLabel("Person or group").selectOption(initial.people[0].id);
    const personalOccasion = page
      .locator("#main")
      .getByLabel("Occasion", { exact: true });
    const labels = () => personalOccasion.locator("option").allTextContents();
    const alexBirthday = (await snapshot()).occasions.find(
      (item) => item.name === "Alex Example · Birthday",
    );
    assert.ok(
      (await labels()).some((label) =>
        label.includes("Alex Example · Birthday"),
      ),
    );
    assert.ok(
      !(await labels()).some((label) =>
        label.includes("Jamie Example · Birthday"),
      ),
    );
    await personalOccasion.selectOption(alexBirthday.id);
    await page.getByLabel("Person or group").selectOption(initial.people[1].id);
    assert.equal(await personalOccasion.inputValue(), "");
    assert.ok(
      !(await labels()).some((label) =>
        label.includes("Alex Example · Birthday"),
      ),
    );
    assert.ok(
      (await labels()).some((label) =>
        label.includes("Jamie Example · Birthday"),
      ),
    );
    assert.ok((await labels()).some((label) => label.includes("Christmas")));
    await page.getByLabel("Person or group").selectOption("");
    assert.ok(!(await labels()).some((label) => label.includes("Birthday")));
    await page.getByLabel("Person or group").selectOption(initial.people[0].id);
    const sortPanel = page.locator("#sortPanel");
    const combinations = page.locator("#creativeCombinations");
    assert.equal(await sortPanel.evaluate((panel) => panel.open), false);
    assert.equal(await combinations.evaluate((panel) => panel.open), false);
    assert.deepEqual(await compactPanels(page.locator("main details.panel")), [
      ["Deck progress", true],
      ["Sort cards", true],
      ["Creative combinations", true],
      ["AI inspiration", true],
    ]);
    await sortPanel.locator("summary").click();
    await btn("Start / resume");
    assert.equal(await sortPanel.evaluate((panel) => panel.open), true);
    const cardHeading = () => page.locator("#sortCardHeading").innerText();
    const first = await cardHeading();
    await btn("Note");
    await fill("detail", "Synthetic observation");
    await modalBtn("Save");
    await btn("Don’t know");
    assert.equal(
      Object.values((await snapshot()).people[0].ratings)[0],
      "unknown",
    );
    await btn("Undo last choice");
    assert.equal(await cardHeading(), first);
    const box = await page.locator("#swipe").boundingBox();
    await page.mouse.move(box.x + 25, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 80);
    await page.mouse.up();
    assert.equal(Object.values((await snapshot()).people[0].ratings)[0], "yes");
    await page.locator("#swipeFeedback.swipe-yes").getByText("✓ Yes").waitFor();
    await page.getByText("✓ Yes", { exact: true }).waitFor({ state: "hidden" });
    const nextBox = await page.locator("#swipe").boundingBox();
    await page.mouse.move(nextBox.x + 130, nextBox.y + 80);
    await page.mouse.down();
    await page.mouse.move(nextBox.x + 30, nextBox.y + 80);
    await page.mouse.up();
    await page.locator("#swipeFeedback.swipe-no").getByText("✕ No").waitFor();
    assert.deepEqual(Object.values((await snapshot()).people[0].ratings), [
      "yes",
      "no",
    ]);
    await btn("Undo last choice");
    assert.equal(await page.getByText("✕ No", { exact: true }).count(), 0);

    const second = await cardHeading();
    await page.close();
    page = await context.newPage();
    watch();
    await page.goto(url);
    await nav("Discover");
    await page.locator("#sortPanel summary").click();
    assert.equal(await cardHeading(), second);
    await page.getByLabel("Person or group").selectOption(initial.people[1].id);
    await btn("Start / resume");
    assert.equal(await cardHeading(), first);
    assert.equal(Object.keys((await snapshot()).people[1].ratings).length, 0);
    const sortMode = page.getByLabel("Mode", { exact: true });
    await sortMode.selectOption("smart");
    await btn("Start / resume");
    assert.equal(await cardHeading(), first);
    await btn("Yes");
    assert.equal(await page.evaluate(() => currentCard().parent), "d0c0");
    await btn("Undo last choice");
    assert.equal(await cardHeading(), first);
    await btn("No");
    assert.equal(await page.evaluate(() => currentCard().parent ?? null), null);
    assert.equal(
      await page.evaluate(() => sortingSession().ids.includes("d0c86")),
      true,
    );
    const counts = await page.evaluate(() => {
      const originalDeck = deck;
      const originalMode = mode;
      const result = S.decks.map((d) => {
        deck = d.id;
        return ["quick", "smart", "full"].map((value) => {
          mode = value;
          return eligibleCards().length;
        });
      });
      deck = originalDeck;
      mode = originalMode;
      return result;
    });
    assert.ok(
      counts.every(
        ([quick, intelligent, full]) =>
          quick < intelligent && intelligent === full,
      ),
    );
    assert.deepEqual(counts.slice(1), [
      [8, 20, 20],
      [21, 110, 110],
      [15, 69, 69],
      [8, 27, 27],
    ]);
    await page.locator("#discoverDeckProgress summary").click();
    await page
      .locator("#discoverDeckProgress li")
      .filter({ hasText: "Shop-bought gifts" })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    await sortMode.selectOption("smart");
    await btn("Start / resume");
    const firstShopCard = await cardHeading();
    await btn("Maybe");
    assert.equal(await page.evaluate(() => currentCard().parent), "d2c0");
    await sortMode.selectOption("quick");
    await btn("Start / resume");
    assert.notEqual(await cardHeading(), firstShopCard);
    await page.getByText("21 applicable · 20 unanswered").waitFor();
    await sortMode.selectOption("smart");
    await page.getByText("110 applicable · 109 unanswered").waitFor();
    await btn("Review choices");
    await page.getByText("1 of 110 · Shop-bought gifts").waitFor();
    await sortMode.selectOption("quick");
    await page.locator("#discoverDeckProgress summary").click();
    await page
      .locator("#discoverDeckProgress li")
      .filter({ hasText: "Gift preferences" })
      .getByRole("button", { name: "Start", exact: true })
      .click();
    assert.equal(await page.locator(".choice").count(), 2);
    const preferenceCard = page.locator("#swipe");
    const preferenceGaps = await preferenceCard
      .locator("button")
      .evaluateAll((buttons) =>
        buttons
          .slice(1)
          .map(
            (button, index) =>
              button.getBoundingClientRect().top -
              buttons[index].getBoundingClientRect().bottom,
          ),
      );
    assert.deepEqual(preferenceGaps, [8, 8]);
    await btn("Either / both");
    await page.getByLabel("Person or group").selectOption(initial.groups[0].id);
    assert.equal(
      await page
        .locator("#creativeCombinations")
        .evaluate((panel) => panel.open),
      false,
    );
    await page
      .getByRole("link", { name: "Jump to creative combinations" })
      .click();
    await btn("Shuffle all");
    assert.equal(
      await page
        .locator("#creativeCombinations")
        .evaluate((panel) => panel.open),
      true,
    );
    for (const [width, columns] of [
      [320, 2],
      [375, 2],
      [800, 3],
    ]) {
      await page.setViewportSize({ width, height: 812 });
      assert.ok(
        (await controlGaps(page.locator(".combination-actions").first()))
          .spaced,
      );
      const summaryGap = await page
        .locator("#creativeCombinations")
        .evaluate((panel) => {
          const summary = panel.querySelector("summary");
          const toolbar = panel.querySelector(".row");
          return (
            toolbar.getBoundingClientRect().top -
            summary.getBoundingClientRect().bottom
          );
        });
      assert.ok(summaryGap >= 8);
      const layout = await page
        .locator(".combination-grid")
        .evaluate((grid) => ({
          columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length,
          cards: grid.childElementCount,
          controlsFit: Array.from(grid.querySelectorAll("button")).every(
            (button) =>
              button.getBoundingClientRect().height >= 44 &&
              button.scrollWidth <= button.clientWidth,
          ),
          pageFits: document.documentElement.scrollWidth <= innerWidth,
        }));
      assert.deepEqual(layout, {
        columns,
        cards: 5,
        controlsFit: true,
        pageFits: true,
      });
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page
      .getByRole("button", { name: /^Choose Interests and hobbies:/ })
      .click();
    await page.locator("#combinationCard").waitFor();
    await modalBtn("Cancel");
    await btn("Lock");
    const combo = () => page.evaluate(() => structuredClone(studio().cards));
    const drawn = await combo();
    await btn("Shuffle all");
    assert.deepEqual((await combo()).d0, drawn.d0);
    await btn("Save combination");
    await modalBtn("Save");
    await btn("Scan barcode");
    assert.equal(
      await page.locator("dialog [name=recipient]:checked").count(),
      2,
    );
    await modalBtn("Cancel");
    await btn("Save my idea");
    await fill("name", "Joint example gift");
    await page
      .getByLabel("Shop", { exact: true })
      .selectOption({ label: "Example shop" });
    await fill("clothingSize", "XL");
    await fill("productCode", "SKU-JOINT");
    await page.locator("#giftPhotoInput").setInputFiles(syntheticPhoto);
    await page.getByText("Photo ready to save.").waitFor();
    assert.equal(await page.locator("dialog #occ").count(), 0);
    await modalBtn("Save");
    assert.equal((await snapshot()).gifts[0].recipients.length, 2);
    assert.equal((await snapshot()).gifts[0].occasion, "");
    const giftId = (await snapshot()).gifts[0].id;
    await nav("Gifts");
    const giftTabs = page.getByRole("group", { name: "Gift views" });
    assert.equal(
      await giftTabs
        .getByRole("button", { name: /Occasion plans/ })
        .getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      await page
        .getByRole("heading", { name: "Joint example gift" })
        .isVisible(),
      false,
    );
    await giftTabs.getByRole("button", { name: /Backlog/ }).click();
    await page.getByRole("heading", { name: "Joint example gift" }).waitFor();
    await btn("Propose for occasion");
    await page.locator("#proposalOccasion").selectOption(christmas);
    await modalBtn("Propose");
    assert.equal((await snapshot()).gifts[0].occasion, christmas);
    await btn("Return to backlog");
    assert.equal((await snapshot()).gifts[0].occasion, "");
    await btn("Occasions");
    await page
      .locator(".panel")
      .filter({ hasText: "Christmas 2027" })
      .getByRole("button", { name: "Open plan" })
      .click();
    await btn("Choose from backlog");
    await page.locator("#backlogGift").selectOption(giftId);
    await modalBtn("Propose");
    await page.getByRole("heading", { name: "Shortlisted 1" }).click();
    await btn("Edit");
    await fill("actual", "42");
    await modalBtn("Save");
    await btn("Record purchase");
    await page
      .getByLabel("Shop", { exact: true })
      .selectOption({ label: "Example shop" });
    await modalBtn("Save purchase");
    await page.getByText("Recipient overview", { exact: true }).click();
    for (const name of ["Alex Example", "Jamie Example"]) {
      await page
        .locator(".occasion-recipients li")
        .filter({ hasText: name })
        .getByText("Spent £21.00", { exact: true })
        .waitFor();
    }
    assert.equal((await snapshot()).gifts.length, 1);
    assert.deepEqual(
      (await snapshot()).gifts.map((gift) => [
        gift.id,
        gift.occasion,
        gift.actual,
      ]),
      [[giftId, christmas, "42"]],
    );
    await nav("Gifts");
    await page.getByRole("button", { name: /Gift history/ }).click();
    await page.getByRole("heading", { name: "Joint example gift" }).waitFor();
    const originalGift = (await snapshot()).gifts.find(
      (gift) => gift.id === giftId,
    );
    await btn("Duplicate");
    assert.equal(await page.locator("#name").inputValue(), originalGift.name);
    assert.equal(await page.locator("#giftOccasion").inputValue(), christmas);
    assert.equal(
      await page.locator("#status").inputValue(),
      originalGift.status,
    );
    await modalBtn("Cancel");
    assert.deepEqual((await snapshot()).gifts, [originalGift]);
    await btn("Duplicate");
    await fill("name", "Duplicate gift fixture");
    await page.getByLabel("Jamie Example", { exact: true }).uncheck();
    await page.locator("#giftOccasion").selectOption(alexBirthday.id);
    await page.locator("#status").selectOption("Wrapped");
    await page.locator(".gift-entry-details summary").click();
    assert.equal(
      await page.locator("#actual").inputValue(),
      originalGift.actual,
    );
    await fill("actual", "17.50");
    await modalBtn("Save copy");
    const copiedGifts = (await snapshot()).gifts;
    assert.deepEqual(
      copiedGifts.find((gift) => gift.id === giftId),
      originalGift,
    );
    const copiedGift = copiedGifts.find((gift) => gift.id !== giftId);
    assert.deepEqual(
      [
        copiedGift.name,
        copiedGift.occasion,
        copiedGift.recipients,
        copiedGift.status,
        copiedGift.actual,
        copiedGift.supplier,
      ],
      [
        "Duplicate gift fixture",
        alexBirthday.id,
        [initial.people[0].id],
        "Wrapped",
        "17.50",
        originalGift.supplier,
      ],
    );
    await page
      .locator(".gift-card")
      .filter({ hasText: copiedGift.name })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");
    const header = page.locator("header");
    await header.getByRole("heading", { name: "Gifts", level: 1 }).waitFor();
    const filterGifts = header.getByRole("button", {
      name: "Filter gifts",
      exact: true,
    });
    assert.equal(
      await filterGifts.locator("use").getAttribute("href"),
      "#settings-gear",
    );
    await filterGifts.press("Enter");
    await page
      .locator("#giftRecipientFilter")
      .selectOption(initial.people[0].id);
    await modalBtn("Apply");
    await page
      .getByText("Showing gifts for Alex Example", { exact: true })
      .waitFor();
    await btn("Scan barcode");
    assert.equal(
      await page.getByLabel("Alex Example", { exact: true }).isChecked(),
      true,
    );
    assert.equal(await page.locator("#purchaseOccasion").inputValue(), "");
    await fill("purchaseName", "Gift without an occasion");
    await modalBtn("Save");
    assert.equal(
      (await snapshot()).gifts.find(
        (gift) => gift.name === "Gift without an occasion",
      ).occasion,
      "",
    );
    await page
      .locator(".gift-card")
      .filter({ hasText: "Gift without an occasion" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");
    await filterGifts.click();
    await page.locator("#giftRecipientFilter").selectOption("");
    await modalBtn("Apply");
    assert.equal(await page.locator("#activeGiftFilter").count(), 0);
    await btn("+ Add gift");
    await fill("name", "Draft test gift");
    await page
      .getByRole("checkbox", { name: "Alex Example", exact: true })
      .check();
    const occasionChoices = await page
      .locator("#giftOccasion option")
      .allTextContents();
    assert.equal(occasionChoices[0], "No specific occasion");
    assert.ok(
      occasionChoices.some((label) => label.includes("Christmas 2027")),
    );
    assert.ok(occasionChoices.some((label) => label.includes("Anniversary")));
    const occasionDates = occasionChoices.slice(1).map((label) => {
      const [, day, month, year] = /(\d{2})\/(\d{2})\/(\d{4})$/.exec(label);
      return `${year}-${month}-${day}`;
    });
    assert.deepEqual(occasionDates, [...occasionDates].sort());
    await page.locator("#giftOccasion").selectOption(christmas);
    assert.equal(await page.locator("#status").inputValue(), "Shortlisted");
    await page.locator(".gift-entry-details summary").click();
    await fill("notes", "Synthetic draft note");
    await modalBtn("Scan barcode");
    assert.equal(
      await page.locator("#purchaseName").inputValue(),
      "Draft test gift",
    );
    assert.equal(
      await page.locator("#purchaseNotes").inputValue(),
      "Synthetic draft note",
    );
    assert.equal(await page.locator("#purchaseOccasion").count(), 0);
    await modalBtn("Cancel");

    await btn("+ Add gift");
    await fill("name", "Ordered without an occasion");
    assert.equal(await page.locator("#giftOccasion").inputValue(), "");
    await page.locator("#status").selectOption("Ordered / making");
    await modalBtn("Save");
    const unassigned = (await snapshot()).gifts.find(
      (gift) => gift.name === "Ordered without an occasion",
    );
    assert.deepEqual(
      [unassigned.occasion, unassigned.status, unassigned.method],
      ["", "Ordered / making", "Buy"],
    );
    const orderedGift = page
      .locator(".gift-card")
      .filter({ hasText: unassigned.name });
    for (const [label, stage] of [
      ["Mark received", "Received / made"],
      ["Mark wrapped", "Wrapped"],
      ["Mark given", "Given"],
    ]) {
      await orderedGift
        .getByRole("button", { name: label, exact: true })
        .click();
      assert.equal(
        (await snapshot()).gifts.find((gift) => gift.id === unassigned.id)
          .status,
        stage,
      );
    }
    assert.equal(
      await orderedGift.getByRole("button", { name: /^Mark / }).count(),
      0,
    );
    await orderedGift
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");

    await btn("+ Add gift");
    await fill("name", "Already given test gift");
    await page.locator("[name=recipient]").first().check();
    await page.locator("#giftOccasion").selectOption(christmas);
    await page.locator("#status").selectOption("Given");
    await page.locator(".gift-entry-details summary").click();
    await page.locator("#method").selectOption("Buy");
    await fill("actual", "15.50");
    await page
      .getByLabel("Shop", { exact: true })
      .selectOption({ label: "Example shop" });
    await modalBtn("Save");
    const givenPurchase = (await snapshot()).gifts.find(
      (gift) => gift.name === "Already given test gift",
    );
    assert.deepEqual(
      [
        givenPurchase.occasion,
        givenPurchase.status,
        givenPurchase.method,
        givenPurchase.actual,
        givenPurchase.supplier,
      ],
      [christmas, "Given", "Buy", "15.50", "Example shop"],
    );
    await nav("Home");
    await page.getByRole("button", { name: /Dates.*Calendar/ }).click();
    await page
      .getByRole("button", { name: /25\/12\/2027.*Christmas 2027/ })
      .click();
    await page.getByRole("heading", { name: "People", exact: true }).waitFor();
    await btn("Jamie Example");
    await page
      .getByRole("heading", { name: "Gifts for Jamie Example" })
      .waitFor();
    await btn("+ Gift");
    assert.equal(
      await page.getByLabel("Jamie Example", { exact: true }).isChecked(),
      true,
    );
    assert.equal(
      await page.getByLabel("Alex Example", { exact: true }).isChecked(),
      false,
    );
    assert.equal(await page.locator("#giftOccasion").count(), 0);
    assert.equal(await page.locator("#status").inputValue(), "Shortlisted");
    await fill("name", "Manually added Christmas gift");
    await page.locator("#status").selectOption("Wrapped");
    await page.locator(".gift-entry-details summary").click();
    await page.setViewportSize({ width: 320, height: 812 });
    await page.locator("#deadline").fill("2027-12-24");
    const dateFieldsFit = await page.locator("#modal").evaluate((dialog) => {
      const cost = dialog.querySelector("#actual").getBoundingClientRect();
      return (
        dialog.scrollWidth <= dialog.clientWidth &&
        ["#deadline", "#delivery"].every((id) => {
          const field = dialog.querySelector(id).getBoundingClientRect();
          return field.left === cost.left && field.right < cost.right;
        })
      );
    });
    assert.equal(dateFieldsFit, true);
    await page.setViewportSize({ width: 375, height: 812 });
    await fill("actual", "12.50");
    await modalBtn("Save");
    const manualGift = await snapshot().then((state) =>
      state.gifts.find((gift) => gift.name === "Manually added Christmas gift"),
    );
    assert.deepEqual(
      [
        manualGift.recipients,
        manualGift.occasion,
        manualGift.status,
        manualGift.actual,
      ],
      [[initial.people[1].id], christmas, "Wrapped", "12.50"],
    );
    const christmasGiftHeading = page.getByRole("heading", {
      name: "Manually added Christmas gift",
    });
    const christmasGiftSummary = page.locator("summary").filter({
      hasText: /^For this event \(2\)$/,
    });
    await christmasGiftHeading.waitFor();
    await christmasGiftSummary.click();
    await christmasGiftHeading.waitFor({ state: "hidden" });
    await christmasGiftSummary.click();
    await christmasGiftHeading.waitFor();
    await page
      .locator(".gift-card")
      .filter({ hasText: "Manually added Christmas gift" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");
    await btn("Scan barcode");
    assert.equal(
      await page.getByLabel("Jamie Example", { exact: true }).isChecked(),
      true,
    );
    assert.equal(await page.locator("#purchaseOccasion").count(), 0);
    await modalBtn("Cancel");
    await page.getByRole("heading", { name: "Joint example gift" }).waitFor();
    assert.equal(
      await page
        .getByRole("heading", { name: "Already given test gift" })
        .count(),
      0,
    );
    await btn("Back to event");
    await btn("Alex Example");
    await page.getByRole("heading", { name: "Joint example gift" }).waitFor();
    const givenGift = page
      .locator(".gift-card")
      .filter({ hasText: "Already given test gift" });
    assert.match(await givenGift.innerText(), /Given/);
    await givenGift.getByRole("button", { name: "Edit", exact: true }).click();
    await modalBtn("Delete");
    await btn("Back to event");
    await btn("Back to Calendar");
    await page
      .getByRole("button", { name: /Alex Example · Birthday/ })
      .first()
      .click();
    await btn("Alex Example");
    await page
      .getByText("No gifts for this occasion yet.", { exact: true })
      .waitFor();
    await page.evaluate(
      ({ recipient, christmas }) => {
        S.gifts.push(
          {
            id: "occasion-view-idea",
            name: "Unassigned idea fixture",
            recipients: [recipient],
            occasion: "",
            status: "Idea",
          },
          {
            id: "occasion-view-plan",
            name: "Other plan fixture",
            recipients: [recipient],
            occasion: christmas,
            status: "Shortlisted",
          },
        );
        render();
      },
      { recipient: initial.people[0].id, christmas },
    );
    for (const [label, giftName] of [
      ["Gift ideas", "Unassigned idea fixture"],
      ["Other occasion plans", "Other plan fixture"],
      ["Gift history", "Joint example gift"],
    ]) {
      const section = page.locator("main details.panel").filter({
        has: page.locator("summary").filter({ hasText: label }),
      });
      const gift = section.getByText(giftName, { exact: true });
      await gift.waitFor({ state: "attached" });
      assert.equal(await gift.isVisible(), false);
      await section.locator(":scope > summary").click();
      await gift.waitFor();
    }
    await page.evaluate(() => {
      S.gifts = S.gifts.filter((gift) => !gift.id.startsWith("occasion-view-"));
    });
    await btn("Back to event");
    await btn("Back to Calendar");
    await page
      .getByRole("button", { name: /Jamie Example · Birthday/ })
      .first()
      .click();
    await btn("Jamie Example");
    await btn("+ Gift");
    await modalBtn("Cancel");
    assert.equal(
      (await snapshot()).occasions.some(
        (item) => item.name === "Jamie Example · Birthday",
      ),
      false,
    );
    await btn("+ Gift");
    await fill("name", "Birthday gift fixture");
    await modalBtn("Save");
    const birthdayState = await snapshot();
    const birthdayPlan = birthdayState.occasions.find(
      (item) => item.name === "Jamie Example · Birthday",
    );
    assert.ok(birthdayPlan);
    assert.equal(
      birthdayState.gifts.find((gift) => gift.name === "Birthday gift fixture")
        .occasion,
      birthdayPlan.id,
    );
    const birthdayGiftHeading = page.getByRole("heading", {
      name: "Birthday gift fixture",
    });
    const birthdayGiftSummary = page.locator("summary").filter({
      hasText: /^For this event \(1\)$/,
    });
    const jointGiftHeading = page.getByRole("heading", {
      name: "Joint example gift",
    });
    await birthdayGiftHeading.waitFor();
    assert.equal(await jointGiftHeading.isVisible(), false);
    await page
      .locator("summary")
      .filter({ hasText: /^Gift history \(/ })
      .click();
    await jointGiftHeading.waitFor();
    assert.equal(await birthdayGiftHeading.isVisible(), true);
    await birthdayGiftSummary.click();
    await birthdayGiftHeading.waitFor({ state: "hidden" });
    assert.equal(await jointGiftHeading.isVisible(), true);
    await birthdayGiftSummary.click();
    await birthdayGiftHeading.waitFor();
    await page
      .locator(".gift-card")
      .filter({ hasText: "Birthday gift fixture" })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await modalBtn("Delete");
    await page.evaluate(
      ({ giftId, christmas }) => {
        S.gifts.find((gift) => gift.id === giftId).committed = "40";
        S.gifts.push({
          id: "committed-spend-fixture",
          name: "Awaiting final price",
          recipients: [],
          occasion: christmas,
          status: "Ordered / making",
          method: "Buy",
          committed: "18",
        });
      },
      { giftId, christmas },
    );
    await nav("Home");
    assert.equal(
      await page.locator("main .spending-metrics:visible").count(),
      0,
    );
    const homeLayout = await page.locator("main").evaluate((main) => {
      const occasions = main.querySelector(".event-actions").closest(".panel");
      const shortcuts = main.querySelector(".grid");
      return (
        shortcuts.getBoundingClientRect().bottom <
          occasions.getBoundingClientRect().top && !occasions.open
      );
    });
    assert.equal(homeLayout, true);
    await page
      .locator("summary")
      .filter({ hasText: /^Forthcoming occasions$/ })
      .click();
    const homeChristmas = page.locator(".home-occasion").filter({
      has: page.getByRole("button", { name: /25\/12\/2027.*Christmas 2027/ }),
    });
    assert.deepEqual(await homeChristmas.locator("dt").allTextContents(), [
      "Spent",
      "Committed",
    ]);
    assert.deepEqual(await homeChristmas.locator("dd").allTextContents(), [
      "£42.00",
      "£18.00",
    ]);
    const groupedOccasions = await page
      .locator("main .event-actions")
      .evaluate((list) =>
        [...list.querySelectorAll(".event-row")].every((button) => {
          const card = button.parentElement;
          return (
            card.matches(".home-occasion") &&
            parseFloat(getComputedStyle(card).borderTopWidth) >= 1
          );
        }),
      );
    assert.ok(groupedOccasions);
    await page.getByRole("button", { name: /Spending/ }).click();
    const spendingPanels = page
      .locator("main .panel")
      .filter({ has: page.locator(".spending-metrics") });
    assert.deepEqual(
      await spendingPanels.first().locator("dd").allTextContents(),
      ["£42.00", "£18.00"],
    );
    const christmasMetrics = spendingPanels.filter({
      has: page.getByRole("heading", { name: "Christmas 2027", exact: true }),
    });
    assert.deepEqual(await christmasMetrics.locator("dt").allTextContents(), [
      "Spent",
      "Committed",
      "Budget",
      "Remaining",
    ]);
    assert.deepEqual(await christmasMetrics.locator("dd").allTextContents(), [
      "£42.00",
      "£18.00",
      "£100.00",
      "£40.00",
    ]);
    await page.evaluate((giftId) => {
      delete S.gifts.find((gift) => gift.id === giftId).committed;
      S.gifts = S.gifts.filter((gift) => gift.id !== "committed-spend-fixture");
    }, giftId);
    await page.evaluate(() => {
      S.gifts.push(
        ...Array.from({ length: 12 }, (_, i) => ({
          id: "scroll-example-" + i,
          name: "Scroll fixture " + i,
          recipients: [],
          status: "Idea",
          occasion: "",
        })),
      );
      giftView = "backlog";
    });
    await nav("Gifts");
    await page.setViewportSize({ width: 320, height: 700 });
    const titleFits = await page.locator("header").evaluate((header) => {
      const title = header.querySelector("h1").getBoundingClientRect();
      const filter = header
        .querySelector("[aria-label='Filter gifts']")
        .getBoundingClientRect();
      const settings = header
        .querySelector("[aria-label='Settings']")
        .getBoundingClientRect();
      return (
        title.right < filter.left &&
        filter.right < settings.left &&
        settings.right <= innerWidth
      );
    });
    assert.ok(titleFits);
    await page.evaluate(() => window.scrollTo(0, 800));
    await page.waitForFunction(() => window.scrollY >= 790);
    const floatingBar = page.getByRole("navigation", {
      name: "Main navigation",
    });
    const cardsTab = floatingBar.getByRole("button", {
      name: "Greeting cards",
      exact: true,
    });
    assert.equal(await cardsTab.innerText(), "Cards");
    const navigation = await floatingBar.evaluate((nav) => {
      const visibleBottom = visualViewport.height + visualViewport.offsetTop;
      const bounds = nav.getBoundingClientRect();
      return {
        bottomGap: Math.round(visibleBottom - bounds.bottom),
        sideGaps: [bounds.left, innerWidth - bounds.right],
        iconsVisible: [...nav.querySelectorAll(".nav-icon")].filter((icon) =>
          icon.checkVisibility(),
        ).length,
        tapTargetsFit: [...nav.querySelectorAll("button")].every((button) => {
          const tap = button.getBoundingClientRect();
          return tap.width >= 44 && tap.height >= 44;
        }),
        topToolsScrolledAway:
          document.querySelector(".gift-toolbar").getBoundingClientRect()
            .bottom < 0,
      };
    });
    assert.deepEqual(navigation, {
      bottomGap: 12,
      sideGaps: [10, 10],
      iconsVisible: 5,
      tapTargetsFit: true,
      topToolsScrolledAway: true,
    });
    assert.equal(
      await floatingBar
        .getByRole("button", { name: "Gifts", exact: true })
        .getAttribute("aria-current"),
      "page",
    );
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    assert.equal(
      await floatingBar.evaluate(
        (nav) =>
          [...document.querySelectorAll("main .gift-card")]
            .at(-1)
            .getBoundingClientRect().bottom < nav.getBoundingClientRect().top,
      ),
      true,
    );
    const middleGiftAction = page
      .locator(".gift-card")
      .nth(5)
      .getByRole("button", { name: "Edit", exact: true });
    const clearsNavigation = await middleGiftAction.evaluate((button) => {
      button.scrollIntoView({ block: "end" });
      const navTop = document.querySelector("#nav").getBoundingClientRect().top;
      return navTop - button.getBoundingClientRect().bottom >= 8;
    });
    assert.equal(clearsNavigation, true);
    const viewportAdjusted = await floatingBar.evaluate((nav) => {
      const viewport = window.visualViewport;
      const reducedHeight = viewport.height - 46;
      try {
        Object.defineProperty(viewport, "height", {
          configurable: true,
          value: reducedHeight,
        });
        viewport.dispatchEvent(new Event("resize"));
        return (
          viewport.offsetTop +
          reducedHeight -
          nav.getBoundingClientRect().bottom
        );
      } finally {
        delete viewport.height;
        viewport.dispatchEvent(new Event("resize"));
      }
    });
    assert.ok(Math.abs(viewportAdjusted - navigation.bottomGap) <= 1);
    await page.setViewportSize({ width: 900, height: 700 });
    const wideBar = await floatingBar.evaluate((nav) => {
      const { left, width, right } = nav.getBoundingClientRect();
      return { width, centred: Math.abs(left - (innerWidth - right)) <= 1 };
    });
    assert.deepEqual(wideBar, { width: 440, centred: true });
    await page.setViewportSize({ width: 320, height: 700 });
    await page
      .locator("nav")
      .getByRole("button", { name: "People", exact: true })
      .click();
    await page.getByRole("heading", { name: "People & groups" }).waitFor();
    await page.evaluate(() => {
      S.gifts = S.gifts.filter(
        (gift) => !gift.id.startsWith("scroll-example-"),
      );
    });
    await page.setViewportSize({ width: 375, height: 812 });

    await nav("Greeting cards");
    await btn("+ Add");
    assert.equal(await page.locator("dialog #name").count(), 0);
    for (const checkbox of await page.locator("dialog [name=recipient]").all())
      await checkbox.check();
    await modalBtn("Save");
    await page.getByRole("heading", { name: "Need a card · 2" }).waitFor();
    const alexCard = page
      .locator(".greeting-checklist li")
      .filter({ hasText: "Alex Example" });
    await alexCard
      .getByRole("button", { name: "Mark bought", exact: true })
      .click();
    await page.getByRole("heading", { name: "Bought · 1" }).waitFor();
    await alexCard
      .getByRole("button", { name: "Mark sent or given", exact: true })
      .click();
    await page.getByRole("heading", { name: "Sent or given · 1" }).waitFor();
    assert.deepEqual(
      (await snapshot()).greetings.map((card) => [
        card.recipients,
        card.status,
      ]),
      [
        [[initial.people[0].id], "Sent or given"],
        [[initial.people[1].id], "Need a card"],
      ],
    );
    await alexCard.getByRole("button", { name: "Edit", exact: true }).click();
    assert.ok(
      (await sectionGap(
        "#modal",
        "#greetingStatus",
        "#greetingStatus + details > summary",
      )) >= 16,
    );
    await page.locator("#greetingStatus").selectOption("Bought");
    await modalBtn("Save");
    await page.getByRole("heading", { name: "Bought · 1" }).waitFor();
    await btn("Settings");
    let wrappedBackupActions = false;
    for (const width of [320, 375, 850]) {
      await page.setViewportSize({ width, height: 812 });
      const backupActions = page.locator(".row").filter({
        has: page.getByRole("button", { name: "Export backup", exact: true }),
      });
      const toolsActions = page.locator(".row").filter({
        has: page.getByRole("button", { name: "Manage decks", exact: true }),
      });
      const backupGaps = await controlGaps(backupActions);
      assert.ok(backupGaps.spaced);
      assert.ok((await controlGaps(toolsActions)).spaced);
      wrappedBackupActions ||= backupGaps.wraps;
    }
    assert.equal(wrappedBackupActions, true);
    await page.setViewportSize({ width: 375, height: 812 });
    await btn("Manage decks");
    await btn("Browse");
    assert.ok(
      (await sectionGap("#modal", "#deckSearch", "#deckResults")) >= 16,
    );
    await page
      .locator("#deckResults")
      .getByRole("button", { name: "Edit", exact: true })
      .first()
      .click();
    assert.ok(
      (await sectionGap("#modal", "#parent", "#parent + .row > button")) >= 16,
    );
    await modalBtn("Cancel");
    await btn("Restore defaults");
    assert.equal(
      await page.getByRole("heading", { name: "Wrapping ideas" }).count(),
      0,
    );
    for (const width of [320, 375, 430, 850]) {
      await page.setViewportSize({ width, height: 812 });
      const layout = await page
        .locator(".deck-panel")
        .first()
        .evaluate((panel) => {
          const heading = panel.querySelector("h3").getBoundingClientRect();
          const count = panel
            .querySelector(".deck-count")
            .getBoundingClientRect();
          const buttons = [
            ...panel.querySelectorAll(".deck-actions button"),
          ].map((button) => button.getBoundingClientRect());
          return {
            countWidth: count.width,
            headingFits: heading.right <= count.left,
            buttonsAlign: buttons.every(
              (button) => button.top === buttons[0].top && button.height >= 44,
            ),
            fitsViewport: document.documentElement.scrollWidth <= innerWidth,
          };
        });
      assert.ok(
        layout.countWidth < 80 &&
          layout.headingFits &&
          layout.buttonsAlign &&
          layout.fitsViewport,
        JSON.stringify({ width, ...layout }),
      );
    }
    await page.setViewportSize({ width: 375, height: 812 });

    await btn("+ Deck");
    await fill("name", "Synthetic pairs");
    await page.locator("#kind").selectOption("pair");
    await modalBtn("Save");
    const customDeck = page
      .locator(".panel")
      .filter({ hasText: "Synthetic pairs" });
    await customDeck
      .getByRole("button", { name: "+ Card", exact: true })
      .click();
    await fill("text", "Test A");
    await fill("alt", "Test B");
    await modalBtn("Save");
    await customDeck
      .getByRole("button", { name: "Browse", exact: true })
      .click();
    await fill("deckSearch", "Test A");
    await page.getByRole("checkbox", { name: "Test A / Test B" }).check();
    await modalBtn("Print checked");
    await page.evaluate(() => {
      window.printCalls = 0;
      window.print = () => {
        window.printCalls++;
      };
    });
    await modalBtn("Preview");
    await page
      .getByRole("heading", { name: "Discovery cards", exact: true })
      .waitFor();
    assert.equal(await page.evaluate(() => window.printCalls), 0);
    assert.equal(await page.locator("#print .sheet").count(), 2);
    assert.equal(
      await page.locator(".print-back").evaluate((el) => el.style.gridColumn),
      "3",
    );
    await btn("Next page");
    await page.getByText("Page 2 of 2", { exact: true }).waitFor();
    const cardDownload = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download PDF" }).click();
    const downloadedCards = (
      await readFile(await (await cardDownload).path())
    ).toString("latin1");
    assert.match(downloadedCards, /^%PDF-1.4/);
    assert.match(downloadedCards, /\/Count 2\b/);
    assert.match(downloadedCards, /\/MediaBox \[0 0 595\.28 841\.89\]/);
    const xrefOffset = Number(/startxref\n(\d+)/.exec(downloadedCards)[1]);
    assert.equal(downloadedCards.slice(xrefOffset, xrefOffset + 4), "xref");
    await btn("Print");
    assert.equal(await page.evaluate(() => window.printCalls), 1);
    await page.emulateMedia({ media: "print" });
    assert.equal(await page.locator("nav").isVisible(), false);
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
    });
    assert.match(pdf.toString("latin1"), /\/Count 2\b/);
    assert.match(pdf.toString("latin1"), /\/MediaBox \[0 0 (595|594)\./);
    await page.emulateMedia({ media: "screen" });
    await btn("Close preview");
    await nav("Home");
    await page.getByRole("button", { name: /Dates.*Calendar/ }).click();
    await context.setOffline(true);
    await btn("Print calendar");
    await page.locator("#calendarFormat").selectOption("perpetual");
    await modalBtn("Preview");
    await page
      .getByRole("heading", { name: "Calendar", exact: true })
      .waitFor();
    const calendarDownload = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download PDF" }).click();
    assert.match(
      (await readFile(await (await calendarDownload).path())).toString(
        "latin1",
      ),
      /\/Count [1-9]/,
    );
    await btn("Close preview");
    await context.setOffline(false);

    await btn("Settings");
    await page.route("https://api.openai.com/v1/models", async (route) => {
      assert.equal(
        route.request().headers().authorization,
        "Bearer synthetic-credential",
      );
      await route.fulfill({
        json: {
          data: [
            { id: "gpt-4o-mini" },
            { id: "gpt-4.1-mini" },
            { id: "gpt-4o-realtime-preview" },
          ],
        },
      });
    });
    await fill("key", "synthetic-credential");
    await btn("Save AI settings");
    await page.locator("#model option").first().waitFor({ state: "attached" });
    assert.equal(await page.locator("#model option").count(), 2);
    await page.locator("#model").selectOption("gpt-4.1-mini");
    assert.equal((await snapshot()).settings.model, "gpt-4.1-mini");

    await nav("Discover");
    await page.getByText("AI inspiration", { exact: true }).click();
    await btn("Copy AI prompt");
    await modalBtn("Paste AI response");
    await fill("pastedResponse", "A ticket to a local pottery workshop.");
    await modalBtn("Import ideas");
    await page.getByText(/Couldn’t read an idea list/).waitFor();
    await modalBtn("Save as one idea");
    assert.equal(
      await page.locator("#notes").inputValue(),
      "A ticket to a local pottery workshop.",
    );
    await modalBtn("Cancel");
    await btn("Paste AI response");
    const fence = String.fromCharCode(96).repeat(3);
    await fill(
      "pastedResponse",
      [
        "Here are some ideas:",
        fence + "json",
        JSON.stringify([
          { title: "Pasted workshop", description: "Try making a mug." },
        ]),
        fence,
      ].join("\n"),
    );
    await modalBtn("Import ideas");
    const importedIdea = page
      .locator(".panel")
      .filter({
        has: page.getByRole("heading", {
          name: "Pasted workshop",
          exact: true,
        }),
      })
      .last();
    await importedIdea
      .getByRole("button", { name: "Save", exact: true })
      .click();
    assert.equal(await page.locator("#name").inputValue(), "Pasted workshop");
    await modalBtn("Cancel");

    assert.equal(await importedIdea.count(), 1);
    await importedIdea
      .getByRole("button", { name: "Save", exact: true })
      .click();
    await modalBtn("Save");
    await page
      .getByRole("heading", { name: "Pasted workshop", exact: true })
      .waitFor({ state: "hidden" });
    const savedWorkshop = (await snapshot()).gifts.find(
      (gift) => gift.name === "Pasted workshop",
    );
    assert.equal(savedWorkshop.status, "Idea");
    await page.evaluate((id) => {
      S.gifts = S.gifts.filter((gift) => gift.id !== id);
      save();
    }, savedWorkshop.id);

    const exampleTitles = [
      "An Original Newspaper from a Significant Date",
      "The Sporting Ground Bucket List",
      "A Family History Discovery Box",
      "A Digital Passport of Past Adventures",
      "A Historic Theatre Experience",
    ];
    const examples = exampleTitles.map((title) => ({
      title,
      description: 'A gift with a date, commas, "quotes" and {details}.',
      interests: ["History", "Reading"],
      cost: "£40–£90 estimated",
      effort: 2,
    }));
    await btn("Paste AI response");
    await fill(
      "pastedResponse",
      examples.map((idea) => JSON.stringify(idea)).join(", "),
    );
    await modalBtn("Import ideas");
    for (const title of exampleTitles)
      await page.getByRole("heading", { name: title, exact: true }).waitFor();
    assert.deepEqual(
      await page.evaluate((list) => {
        const [first, second] = list;
        return [
          JSON.stringify(first),
          JSON.stringify({ ideas: list }),
          list.map((idea) => JSON.stringify(idea)).join("\n"),
          "Here are the ideas: " + JSON.stringify([first, second]) + "\nEnjoy!",
        ].map((value) => parsePastedIdeas(value).map((idea) => idea.title));
      }, examples),
      [
        [exampleTitles[0]],
        exampleTitles,
        exampleTitles,
        exampleTitles.slice(0, 2),
      ],
    );

    const proposedHeading = (title) =>
      page.getByRole("heading", { name: title, exact: true });
    const firstIdea = page
      .locator(".panel")
      .filter({ has: proposedHeading(exampleTitles[0]) })
      .last();
    await firstIdea
      .getByRole("button", { name: "Reject", exact: true })
      .click();
    await modalBtn("Cancel");
    await proposedHeading(exampleTitles[0]).waitFor();
    await firstIdea
      .getByRole("button", { name: "Reject", exact: true })
      .click();
    await modalBtn("Reject");
    await proposedHeading(exampleTitles[0]).waitFor({ state: "hidden" });
    await proposedHeading(exampleTitles[1]).waitFor();
    assert.ok(
      (await snapshot()).feedback.some(
        (item) => item.idea === exampleTitles[0],
      ),
    );

    await page.route("https://api.openai.com/**", (route) =>
      route.fulfill({
        json: {
          choices: [
            {
              message: {
                content: JSON.stringify([
                  {
                    title: "Example suggestion",
                    description: "Test",
                    cost: "£10",
                  },
                ]),
              },
            },
          ],
        },
      }),
    );
    await btn("Generate ideas");
    assert.doesNotMatch(
      await page.locator("#sendPrompt").inputValue(),
      /Alex Example|Jamie Example/,
    );
    await modalBtn("Send to provider");
    await page.getByRole("heading", { name: "Example suggestion" }).waitFor();
    await page.unroute("https://api.openai.com/**");
    await page.route("https://api.openai.com/**", (route) =>
      route.fulfill({ status: 429, json: {} }),
    );
    await btn("Generate ideas");
    await modalBtn("Send to provider");
    await page.getByText(/Provider limit reached/).waitFor();
    await btn("Settings");
    await page.locator("select").first().selectOption("gemini");
    await page.route(
      "https://generativelanguage.googleapis.com/v1beta/models**",
      async (route) => {
        assert.equal(
          route.request().headers()["x-goog-api-key"],
          "synthetic-credential-gemini",
        );
        const query = new URL(route.request().url()).searchParams;
        assert.equal(query.has("key"), false);
        if (query.has("pageToken")) {
          await route.fulfill({
            json: {
              models: [
                {
                  name: "models/gemini-2.5-pro",
                  displayName: "Gemini Pro",
                  supportedGenerationMethods: ["generateContent"],
                },
              ],
            },
          });
        } else {
          await route.fulfill({
            json: {
              models: [
                {
                  name: "models/embedding",
                  supportedGenerationMethods: ["embedContent"],
                },
              ],
              nextPageToken: "second-page",
            },
          });
        }
      },
    );
    await fill("key", "synthetic-credential-gemini");
    await btn("Save AI settings");
    await page
      .locator("#model option[value='gemini-2.5-pro']")
      .waitFor({ state: "attached" });
    assert.equal(
      await page.locator("#model option[value='embedding']").count(),
      0,
    );
    await page.locator("#model").selectOption("gemini-2.5-pro");
    assert.equal((await snapshot()).settings.model, "gemini-2.5-pro");
    await page.unroute(
      "https://generativelanguage.googleapis.com/v1beta/models**",
    );
    await page.route(
      "https://generativelanguage.googleapis.com/v1beta/models",
      (route) => route.fulfill({ status: 401, json: {} }),
    );
    await btn("Save AI settings");
    await page.getByText(/Could not load models.*Check the API key/).waitFor();
    assert.equal(
      await page.locator("input#model").inputValue(),
      "gemini-2.5-pro",
    );

    await nav("Discover");
    await page.route("https://generativelanguage.googleapis.com/**", (route) =>
      route.fulfill({
        json: {
          candidates: [
            {
              content: {
                parts: [
                  { text: '[{"title":"Gemini example","description":"Test"}]' },
                ],
              },
            },
          ],
        },
      }),
    );
    await btn("Generate ideas");
    await modalBtn("Send to provider");
    await page.getByText("Gemini example", { exact: true }).waitFor();
    assert.equal(
      await page.evaluate(() => {
        try {
          parseIdeas('[{"title":"Malformed","description":12}]');
          return false;
        } catch {
          return true;
        }
      }),
      true,
    );

    await btn("Settings");
    await page.close();
    page = await context.newPage();
    watch();
    await page.route("https://api.openai.com/v1/models", (route) =>
      route.fulfill({ json: { data: [{ id: "gpt-4o-mini" }] } }),
    );
    await page.route(
      "https://generativelanguage.googleapis.com/v1beta/models",
      (route) => route.fulfill({ json: { models: [] } }),
    );
    await page.goto(url);
    await btn("Settings");
    assert.equal(
      await page.locator("#key").getAttribute("placeholder"),
      "Key saved on this device",
    );
    assert.equal(await page.locator("#key").inputValue(), "");
    assert.deepEqual(
      await page.evaluate(() => [savedAIKey("openai"), savedAIKey("gemini")]),
      ["synthetic-credential", "synthetic-credential-gemini"],
    );
    await page.getByLabel("Provider").selectOption("openai");
    assert.equal(
      await page.locator("#key").getAttribute("placeholder"),
      "Key saved on this device",
    );
    await btn("Clear API key");
    assert.deepEqual(
      await page.evaluate(() => [savedAIKey("openai"), savedAIKey("gemini")]),
      ["", "synthetic-credential-gemini"],
    );
    const backupEvent = page.waitForEvent("download");
    await btn("Export backup");
    const backupFile = await (await backupEvent).path();
    assert.ok((await stat(backupFile)).size > 0);
    assert.doesNotMatch(
      await readFile(backupFile, "utf8"),
      /synthetic-credential/,
    );
    await btn("Export CSV");
    await page.locator("#csvType").selectOption("spending");
    const csvEvent = page.waitForEvent("download");
    await modalBtn("Download");
    assert.match(
      await readFile(await (await csvEvent).path(), "utf8"),
      /Joint example gift.*42/,
    );
    await btn("Clear local data");
    assert.deepEqual(
      await page.evaluate(() => [savedAIKey("openai"), savedAIKey("gemini")]),
      ["", ""],
    );

    await page.locator("input[type=file]").setInputFiles(backupFile);
    await page.waitForFunction(
      () => S.gifts.length === 1 && S.discovery.saved.length === 1,
    );
    const restored = await snapshot();
    assert.equal(restored.gifts[0].productCode, "SKU-JOINT");
    assert.equal(restored.gifts[0].clothingSize, "XL");
    assert.equal(restored.gifts[0].supplier, "Example shop");
    assert.match(restored.gifts[0].photo, /^data:image\/jpeg;base64,/);
    assert.deepEqual(restored.shops, ["Example shop"]);
    await page.locator("input[type=file]").setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"people":[]}'),
    });
    assert.equal((await snapshot()).gifts.length, 1);

    await context.setOffline(true);
    await page.reload();
    assert.deepEqual(
      await page.evaluate(async () => {
        const manifest = await (await fetch("manifest.json")).json();
        const paths = [
          document.querySelector('link[rel="icon"]').href,
          document.querySelector('link[rel="apple-touch-icon"]').href,
          ...manifest.icons.map((icon) => icon.src),
        ];
        return Promise.all(
          paths.map(async (path) => {
            const response = await fetch(path);
            const icon = await createImageBitmap(await response.blob());
            const dimensions = [icon.width, icon.height];
            icon.close();
            return dimensions;
          }),
        );
      }),
      [
        [32, 32],
        [180, 180],
        [192, 192],
        [512, 512],
      ],
    );
    await nav("Gifts");
    await page.getByRole("button", { name: /Gift history/ }).click();
    assert.match(await page.locator("main").innerText(), /Joint example gift/);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await context.setOffline(false);
    await btn("Settings");
    await btn("Refresh now");
    await page.getByText("Up to date · v1.1.22", { exact: true }).waitFor();
    await context.setOffline(true);
    await btn("Refresh now");
    await page
      .getByText(
        "Couldn’t check for updates. Check your connection and try again.",
        { exact: true },
      )
      .waitFor();
    await context.setOffline(false);
    newerWorker = true;
    await page.evaluate(async () =>
      (await navigator.serviceWorker.ready).update(),
    );
    await btn("Update ready · reload");
    await page.waitForLoadState();
    assert.equal((await snapshot()).gifts.length, 1);

    await nav("Gifts");
    await page.getByRole("button", { name: /Gift history/ }).click();
    await btn("Edit");
    await modalBtn("Repeat yearly");
    assert.equal(
      await page.locator("#yearlySchedule").inputValue(),
      "christmas",
    );
    await fill("yearlyName", "Yearly calendar");
    await modalBtn("Save");
    const rule = (await snapshot()).yearlyGifts[0];
    assert.equal((await snapshot()).gifts[0].yearlyGiftId, rule.id);
    assert.equal((await snapshot()).gifts[0].yearlyGiftYear, 2027);
    await btn("Occasions");
    await page
      .locator(".panel")
      .filter({ hasText: "Christmas 2027" })
      .getByRole("button", { name: "Open plan" })
      .click();
    await page.getByText("Already added this year", { exact: true }).waitFor();

    await page.clock.setFixedTime(new Date(2028, 0, 24, 12));
    await btn("All occasions");
    await page
      .getByRole("heading", { name: "Christmas 2027", exact: true })
      .waitFor();
    await nav("Gifts");
    await page.getByRole("button", { name: /^Backlog/ }).click();
    const futurePlans = page.locator("details").filter({
      has: page.locator("summary").filter({ hasText: /^Occasion backlog/ }),
    });
    assert.equal(await futurePlans.getByText(/Christmas 2028/).count(), 0);
    await page.clock.setFixedTime(new Date(2028, 0, 25, 12));
    await nav("Home");
    await nav("Gifts");
    await futurePlans.locator("summary").click();
    await futurePlans.getByRole("button", { name: /Christmas 2028/ }).click();
    await page
      .getByRole("heading", { name: "Christmas 2028", exact: true })
      .waitFor();
    const futureChristmas = (await snapshot()).occasions.find(
      (plan) => plan.name === "Christmas 2028",
    );
    assert.equal(futureChristmas.date, "2028-12-25");
    assert.deepEqual(
      futureChristmas.recipients,
      (await snapshot()).occasions.find(
        (plan) => plan.name === "Christmas 2027",
      ).recipients,
    );
    assert.equal(
      (await snapshot()).gifts.some(
        (gift) => gift.occasion === futureChristmas.id,
      ),
      false,
    );
    const customRenewal = await page.evaluate(() => {
      const original = {
        id: "custom-annual-fixture",
        name: "Annual get-together",
        date: "2027-01-31",
        recurring: true,
        recipients: [],
      };
      S.occasions.push(original);
      const renewal = automaticOccasion("annual:2028:custom-annual-fixture");
      const next = resolveOccasion(renewal.id);
      const result = {
        staysOpen: !isArchivedOccasion(original, "2027-02-27"),
        archives: isArchivedOccasion(original, "2027-02-28"),
        copiedDate: S.occasions.find((plan) => plan.id === next).date,
        sameIdOnRepeat: resolveOccasion(renewal.id) === next,
        originalDate: original.date,
      };
      S.occasions = S.occasions.filter(
        (plan) => plan.id !== original.id && plan.id !== next,
      );
      return result;
    });
    assert.deepEqual(customRenewal, {
      staysOpen: true,
      archives: true,
      copiedDate: "2028-01-31",
      sameIdOnRepeat: true,
      originalDate: "2027-01-31",
    });
    await page.clock.setFixedTime(new Date(2028, 11, 1, 12));
    await btn("All occasions");
    const pastOccasions = page.locator("details").filter({
      has: page.locator("summary").filter({ hasText: /^Archived occasions/ }),
    });
    const pastChristmas = pastOccasions.getByRole("heading", {
      name: "Christmas 2027",
      includeHidden: true,
    });
    assert.equal(await pastChristmas.isVisible(), false);
    await pastOccasions.locator("summary").click();
    await pastChristmas.waitFor();
    await pastOccasions
      .locator(".panel")
      .filter({ hasText: "Christmas 2027" })
      .getByRole("button", { name: "Open plan" })
      .click();
    await page.getByRole("heading", { name: "Christmas 2027" }).waitFor();
    await btn("All occasions");

    await page
      .locator(".panel")
      .filter({ hasText: "Christmas 2028" })
      .getByRole("button", { name: "Open plan" })
      .click();
    await btn("Add to plan");
    await page.getByText("Already added this year", { exact: true }).waitFor();
    const repeated = (await snapshot()).gifts[1];
    assert.equal(repeated.name, "Yearly calendar");
    assert.equal(repeated.yearlyGiftYear, 2028);
    assert.equal(repeated.status, "Shortlisted");
    assert.equal(repeated.actual, undefined);
    assert.deepEqual(repeated.recipients, rule.recipients);
    assert.notEqual(repeated.occasion, (await snapshot()).gifts[0].occasion);
    await page.evaluate((id) => addYearlyGift(id, planId), rule.id);
    assert.equal((await snapshot()).gifts.length, 2);

    await page.reload();
    await nav("Gifts");
    await btn("Yearly gifts");
    await page.getByText("Yearly calendar", { exact: true }).waitFor();
    await btn("Edit");
    await page.locator("#yearlyActive").uncheck();
    await modalBtn("Save");
    assert.equal((await snapshot()).yearlyGifts[0].active, false);
    assert.equal((await snapshot()).gifts.length, 2);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
