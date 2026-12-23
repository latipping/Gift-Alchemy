function deadlineRows() {
  return [
    ...S.gifts.filter((gift) => giftPhase(gift) !== "backlog"),
    ...S.greetings.filter(
      (card) => greetingStage(card.status) !== "Sent or given",
    ),
  ]
    .filter(
      (record) =>
        record.deadline && !["Given", "Posted"].includes(record.status),
    )
    .map((record) => ({
      recordId: record.id,
      date: record.deadline,
      name: record.name + " · Deadline",
    }));
}

function upcomingDates() {
  const today = new Date();
  const year = today.getFullYear();
  const localDate = localCalendarDate(today);
  return [
    ...new Map(
      [...dateRows(year), ...dateRows(year + 1), ...deadlineRows()].map(
        (row) => [JSON.stringify(row), row],
      ),
    ).values(),
  ]
    .filter((row) => row.date >= localDate)
    .sort((a, b) => a.date.localeCompare(b.date));
}

let selectedEvent;
let eventSource;
let eventPersonId;
let giftBackPage;

function calendarEventRow(row) {
  return `<p>${btn(
    esc(displayProfileDate(row.date) + " · " + row.name),
    `openCalendarEvent(${esc(JSON.stringify(row))})`,
    "secondary event-row",
  )}</p>`;
}

function openCalendarEvent(row) {
  eventSource = page;
  selectedEvent = row;
  go("Event people");
}

function eventOccasionId(row) {
  const id = row.occasionId;
  const automatic = id && automaticOccasion(id);
  return (automatic && existingAutomaticPlan(automatic)?.id) || id;
}

function eventRecipients(row) {
  const ids = new Set([row.personId]);
  const records = [...S.gifts, ...S.greetings];
  const planId = eventOccasionId(row);
  if (planId) {
    const plan = S.occasions.find((item) => item.id === planId);
    for (const id of plan?.recipients ?? []) ids.add(id);
    for (const record of records.filter((item) => item.occasion === planId)) {
      for (const id of record.recipients) ids.add(id);
    }
  }
  if (row.recordId) {
    const record = records.find((item) => item.id === row.recordId);
    for (const id of record?.recipients ?? []) ids.add(id);
  }
  return alphabetical(S.people).filter((profile) => ids.has(profile.id));
}

function eventRecipientButtons(row, backPage) {
  const people = eventRecipients(row);
  return people.length
    ? `<div class="row">${people
        .map((profile) =>
          btn(
            esc(profile.name),
            `openEventPerson('${profile.id}', ${esc(JSON.stringify(row))}, '${backPage}')`,
            "secondary",
          ),
        )
        .join("")}</div>`
    : "";
}

function eventPeople() {
  const row = selectedEvent;
  return `${btn("Back to " + eventSource, "go(eventSource)", "secondary")}
    <h2>${esc(row.name)}</h2><p>${esc(displayProfileDate(row.date))}</p>
    <h3>People</h3>
    ${eventRecipientButtons(row, "Event people") || "<p>No people are linked to this event yet.</p>"}
    ${
      row.occasionId
        ? `<p>${btn("Open occasion plan", `openOccasion('${row.occasionId}')`)}</p>`
        : ""
    }`;
}

function openEventPerson(id, row, backPage) {
  eventPersonId = id;
  selectedEvent = row;
  giftBackPage = backPage;
  go("Person gifts");
}

function eventPersonGifts() {
  const profile = S.people.find((person) => person.id === eventPersonId);
  const gifts = S.gifts.filter((gift) =>
    gift.recipients.includes(eventPersonId),
  );
  const planId = eventOccasionId(selectedEvent);
  const isEventGift = (gift) =>
    gift.id === selectedEvent.recordId || (planId && gift.occasion === planId);
  const linked = gifts.filter(isEventGift);
  const other = gifts.filter((gift) => !isEventGift(gift));
  const show = (list) => list.map((gift) => giftCard(gift)).join("");
  return `${btn(giftBackPage === "Event people" ? "Back to event" : "Back to occasion plan", "go(giftBackPage)", "secondary")}
    <h2>Gifts for ${esc(profile?.name ?? "this person")}</h2>
    ${planId ? `<p>${esc(selectedEvent.name)}</p>` : ""}
    ${profile ? personGiftActions(profile.id, planId) : ""}
    ${linked.length && planId ? `<div class="row">${btn("Move gifts to a stage", `moveGiftStages('${planId}','${eventPersonId}')`, "secondary")}</div>` : ""}
    ${linked.length ? `<h3>For this event</h3>${show(linked)}` : ""}
    ${other.length ? `<h3>${linked.length ? "Other gifts" : "All statuses"}</h3>${show(other)}` : ""}
    ${gifts.length ? "" : "<p>No gifts recorded for this person yet.</p>"}`;
}

function printCalendar() {
  const today = new Date();
  modal(
    "Print calendar",
    `<label for="calendarFormat">Format</label>${select(
      "calendarFormat",
      [
        ["annual", "Annual"],
        ["monthly", "Monthly"],
        ["perpetual", "Perpetual birthdays and anniversaries"],
      ],
      "annual",
    )}` +
      field("Year", "calendarYear", today.getFullYear(), "number") +
      field(
        "Month for monthly print (1–12)",
        "calendarMonth",
        today.getMonth() + 1,
        "number",
      ) +
      '<label class="inline-check"><input type="checkbox" id="calendarOccasions" checked> Include occasion names</label>',
    () => {
      const year = Number(val("calendarYear"));
      const month = Number(val("calendarMonth"));
      const format = val("calendarFormat");
      if (
        !Number.isInteger(year) ||
        year < 1900 ||
        year > 9999 ||
        (format === "monthly" &&
          (!Number.isInteger(month) || month < 1 || month > 12))
      ) {
        alert("Enter a valid year and month.");
        return false;
      }
      const birthdays = S.people.flatMap((profile) =>
        [
          ["birthday", "Birthday"],
          ["anniversary", "Anniversary"],
        ].flatMap(([key, label]) =>
          profile[key]
            ? [
                {
                  name: profile.name + " · " + label,
                  date: annualDate(
                    profile[key],
                    format === "perpetual" ? 2000 : year,
                  ),
                },
              ]
            : [],
        ),
      );
      const rows =
        format !== "perpetual" && $("calendarOccasions").checked
          ? dateRows(year)
          : birthdays;
      const months =
        format === "monthly"
          ? [month]
          : Array.from({ length: 12 }, (_, index) => index + 1);
      const title =
        format === "perpetual"
          ? "Birthdays and anniversaries"
          : "Gift Alchemy · " + year;
      const content = months.map((value) => ({
        name: new Date(year, value - 1).toLocaleString("en-GB", {
          month: "long",
        }),
        items: rows
          .filter(
            (row) =>
              Number(row.date.slice(5, 7)) === value &&
              (format === "perpetual" || Number(row.date.slice(0, 4)) === year),
          )
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((row) => row.date.slice(8) + " · " + row.name),
      }));
      const html = `<h1>${esc(title)}</h1><div class="print-calendar">${content
        .map(
          (month) =>
            `<section><h2>${esc(month.name)}</h2>${month.items.map((item) => `<p>${esc(item)}</p>`).join("") || "<p>—</p>"}</section>`,
        )
        .join("")}</div>`;
      openPrintPreview(
        "Calendar",
        html,
        calendarPrintPages(title, content),
        "Print on A4, or download the PDF to print from Files.",
      );
      return false;
    },
    "Preview",
  );
}

function spending() {
  const combined = [...S.gifts, ...S.greetings];
  const sum = (records, key) =>
    records.reduce((total, record) => total + (Number(record[key]) || 0), 0);
  return `<h2>Spending and budgets</h2>${panel(`<h3>All recorded gifts and greeting cards</h3>
    <p>Actual ${money(sum(combined, "actual"))} · Committed ${money(sum(combined, "committed"))}</p>
    <p>Estimated on shortlisted gifts ${money(
      sum(
        S.gifts.filter(
          (gift) =>
            giftPhase(gift) === "proposed" && gift.status === "Shortlisted",
        ),
        "estimate",
      ),
    )}</p>
    <p>Outstanding gifts to order or make · ${S.gifts.filter((gift) => giftPhase(gift) === "proposed" && gift.status === "Decided").length}</p>`)}
    ${S.occasions
      .map((occasion) => {
        const records = combined.filter(
          (record) => record.occasion === occasion.id,
        );
        const actual = sum(records, "actual");
        const committed = sum(
          records.filter(
            (record) => record.actual == null || record.actual === "",
          ),
          "committed",
        );
        return panel(`<h3>${esc(occasion.name)}</h3><p>Actual ${money(actual)} · Awaiting final cost ${money(committed)}</p>
        ${occasion.budget !== "" && occasion.budget != null ? `<p>Budget ${money(occasion.budget)} · Remaining ${money(Number(occasion.budget) - actual - committed)}</p>` : ""}`);
      })
      .join("")}`;
}

function exportCsv() {
  modal(
    "Export CSV",
    `<label for="csvType">Data to export</label>
    ${select(
      "csvType",
      [
        ["gifts", "Gifts"],
        ["greetings", "Greeting cards"],
        ["occasions", "Occasions"],
        ["spending", "Expenditure"],
      ],
      "gifts",
    )}`,
    () => {
      const type = val("csvType");
      const rows =
        type === "occasions"
          ? [
              ["Name", "Date", "Recurring", "Budget (GBP)"],
              ...S.occasions.map((o) => [
                o.name,
                displayProfileDate(o.date),
                o.recurring ? "Yes" : "No",
                o.budget,
              ]),
            ]
          : [
              [
                "Type",
                "Name",
                "Recipients",
                "Occasion",
                "Status",
                "Estimated (GBP)",
                "Committed (GBP)",
                "Actual (GBP)",
                "Deadline",
                ...(type === "gifts"
                  ? ["Shop", "Clothing size", "Product code"]
                  : []),
              ],
              ...[
                ...(type !== "greetings"
                  ? S.gifts.map((g) => ["Gift", g])
                  : []),
                ...(type !== "gifts"
                  ? S.greetings.map((g) => ["Greeting card", g])
                  : []),
              ].map(([label, record]) => [
                label,
                record.name,
                recipients(record.recipients),
                S.occasions.find((o) => o.id === record.occasion)?.name,
                label === "Greeting card"
                  ? greetingStage(record.status)
                  : record.status,
                record.estimate,
                record.committed,
                record.actual,
                displayProfileDate(record.deadline),
                ...(type === "gifts"
                  ? [record.supplier, record.clothingSize, record.productCode]
                  : []),
              ]),
            ];
      const cell = (value) => {
        const text = String(value ?? "");
        const safe =
          /^[\s]*[=+\-@]/.test(text) && !/^-?\d+(?:\.\d+)?$/.test(text)
            ? "'" + text
            : text;
        return '"' + safe.replaceAll('"', '""') + '"';
      };
      download(
        "gift-alchemy-" + type + ".csv",
        rows.map((row) => row.map(cell).join(",")).join("\r\n"),
        "text/csv;charset=utf-8",
      );
      $("modal").close();
      return false;
    },
    "Download",
  );
}
