function upcomingDates() {
  const today = new Date();
  const year = today.getFullYear();
  const localDate = [
    year,
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
  const deadlines = [...S.gifts, ...S.greetings]
    .filter(
      (record) =>
        record.deadline && !["Given", "Posted"].includes(record.status),
    )
    .map((record) => ({
      date: record.deadline,
      name: record.name + " · Deadline",
    }));
  return [
    ...new Map(
      [...dateRows(year), ...dateRows(year + 1), ...deadlines].map((row) => [
        row.date + ":" + row.name,
        row,
      ]),
    ).values(),
  ]
    .filter((row) => row.date >= localDate)
    .sort((a, b) => a.date.localeCompare(b.date));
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
      $("print").innerHTML =
        `<h1>${format === "perpetual" ? "Birthdays and anniversaries" : "Gift Alchemy · " + year}</h1>
      <div class="print-calendar">${months
        .map(
          (
            value,
          ) => `<section><h2>${new Date(year, value - 1).toLocaleString("en-GB", { month: "long" })}</h2>
      ${
        rows
          .filter((row) => Number(row.date.slice(5, 7)) === value)
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((row) => `<p>${esc(row.date.slice(8))} · ${esc(row.name)}</p>`)
          .join("") || "<p>—</p>"
      }</section>`,
        )
        .join("")}</div>`;
      $("modal").close();
      setTimeout(() => window.print(), 0);
      return false;
    },
    "Print",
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
        S.gifts.filter((gift) => gift.status === "Shortlisted"),
        "estimate",
      ),
    )}</p>
    <p>Outstanding gifts to order or make · ${S.gifts.filter((gift) => gift.status === "Decided").length}</p>`)}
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
        ["gifts", "Presents"],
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
              ],
              ...[
                ...(type !== "greetings"
                  ? S.gifts.map((g) => ["Present", g])
                  : []),
                ...(type !== "gifts"
                  ? S.greetings.map((g) => ["Greeting card", g])
                  : []),
              ].map(([label, record]) => [
                label,
                record.name,
                recipients(record.recipients),
                S.occasions.find((o) => o.id === record.occasion)?.name,
                record.status,
                record.estimate,
                record.committed,
                record.actual,
                displayProfileDate(record.deadline),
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
