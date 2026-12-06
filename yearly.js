function yearlySchedules() {
  return [
    ["christmas", "Christmas"],
    ...S.people.flatMap((profile) =>
      Object.entries(profileOccasionLabels)
        .filter(([field]) => profile[field])
        .map(([field, label]) => [
          `${field}:${profile.id}`,
          `${profile.name} · ${label}`,
        ]),
    ),
  ];
}

function yearlyEvent(schedule, year) {
  const [kind, personId] = schedule.split(":");
  return automaticOccasion([kind, year, personId].filter(Boolean).join(":"));
}

function planMatchesYearlyGift(plan, rule, year) {
  const event = yearlyEvent(rule.schedule, year);
  return (
    event &&
    plan &&
    (plan.calendarKey === event.id ||
      (plan.date === event.date && occasionRefersToAutomaticEvent(plan, event)))
  );
}

function addedYearlyGift(rule, year) {
  return S.gifts.find(
    (gift) =>
      gift.yearlyGiftId === rule.id &&
      (gift.yearlyGiftYear === year ||
        planMatchesYearlyGift(
          S.occasions.find((plan) => plan.id === gift.occasion),
          rule,
          year,
        )),
  );
}

function editYearlyGift(id, personId = "", giftId = "") {
  const source = S.gifts.find((item) => item.id === giftId);
  const existing = S.yearlyGifts.find((item) => item.id === id);
  const sourcePlan = S.occasions.find((plan) => plan.id === source?.occasion);
  const sourceYear = Number(sourcePlan?.date?.slice(0, 4));
  const schedules = yearlySchedules();
  const inferred = schedules.find(([schedule]) =>
    planMatchesYearlyGift(sourcePlan, { schedule }, sourceYear),
  )?.[0];
  const rule = existing ?? {
    id: uid(),
    name: source?.name ?? "",
    schedule: inferred ?? "christmas",
    recipients: source?.recipients ?? (personId ? [personId] : []),
    method: source?.method ?? "Buy",
    estimate: source?.estimate,
    notes: source?.notes,
    active: true,
  };
  if (!schedules.some(([value]) => value === rule.schedule))
    schedules.push([rule.schedule, "Unavailable occasion"]);
  modal(
    existing ? "Edit yearly present" : "Yearly present",
    field("Gift", "yearlyName", rule.name) +
      `<fieldset><legend>Recipients</legend>${checks(rule.recipients)}</fieldset>
    <label for="yearlySchedule">Repeat every year for</label>
    ${select("yearlySchedule", schedules, rule.schedule)}
    <label for="yearlyMethod">Make or buy</label>
    ${select(
      "yearlyMethod",
      [
        ["Buy", "Buy"],
        ["Make", "Make"],
        ["", "Undecided"],
      ],
      rule.method,
    )}` +
      field("Estimated cost (£)", "yearlyEstimate", rule.estimate, "number") +
      area("Notes", "yearlyNotes", rule.notes) +
      `<label class="inline-check"><input type="checkbox" id="yearlyActive" ${rule.active ? "checked" : ""}> Remind me each year</label>`,
    () => {
      const name = val("yearlyName").trim();
      const people = selected();
      if (!name || !people.length) {
        alert("Enter a gift and choose at least one recipient.");
        return false;
      }
      Object.assign(rule, {
        name,
        recipients: people,
        schedule: val("yearlySchedule"),
        method: val("yearlyMethod"),
        estimate: val("yearlyEstimate"),
        notes: val("yearlyNotes"),
        active: $("yearlyActive").checked,
      });
      if (!existing) S.yearlyGifts.push(rule);
      if (source && !source.yearlyGiftId) {
        const now = new Date();
        const currentYear = now.getFullYear();
        const next = yearlyEvent(rule.schedule, currentYear);
        const year =
          next?.date < localCalendarDate(now) ? currentYear + 1 : currentYear;
        if (
          planMatchesYearlyGift(sourcePlan, rule, sourceYear) ||
          (next && giftPhase(source) === "backlog")
        ) {
          source.yearlyGiftId = rule.id;
          source.yearlyGiftYear = sourcePlan ? sourceYear : year;
        }
      }
    },
  );
}

function yearlyGiftFromRecord(id) {
  const gift = S.gifts.find((item) => item.id === id);
  $("modal").close();
  editYearlyGift(gift?.yearlyGiftId, "", id);
}

function yearlyGiftList(rules) {
  const schedules = new Map(yearlySchedules());
  return rules
    .map(
      (rule) => `<div class="row yearly-gift-row"><div>
    <strong>${esc(rule.name)}</strong>
    <small>${esc([recipients(rule.recipients), schedules.get(rule.schedule) ?? "Occasion unavailable", !rule.active && "Paused"].filter(Boolean).join(" · "))}</small>
    </div>${btn("Edit", `editYearlyGift('${rule.id}')`, "secondary")}</div>`,
    )
    .join("");
}

function yearlyGiftsPage() {
  return `${btn("Back to Presents", "go('Presents')", "secondary")}<h2 class="progress-heading">Yearly presents</h2>
    <p>Save a regular gift once. It will appear as a reminder in each year’s occasion plan.</p>
    ${btn("+ Yearly present", "editYearlyGift()")}
    ${S.yearlyGifts.length ? panel(yearlyGiftList(S.yearlyGifts)) : "<p>No yearly presents yet.</p>"}`;
}

function profileYearlyGifts(profile) {
  const rules = S.yearlyGifts.filter((rule) =>
    rule.recipients.includes(profile.id),
  );
  return `<details class="panel"><summary>Yearly presents${rules.length ? ` (${rules.length})` : ""}</summary>
    ${yearlyGiftList(rules)}${btn("+ Yearly present", `editYearlyGift(null,'${profile.id}')`, "secondary")}</details>`;
}

function yearlyGiftReminders(plan) {
  if (!plan.date) return "";
  const year = Number(plan.date.slice(0, 4));
  const rules = S.yearlyGifts.filter(
    (rule) =>
      rule.active &&
      rule.recipients.some((id) =>
        S.people.some((profile) => profile.id === id),
      ) &&
      planMatchesYearlyGift(plan, rule, year),
  );
  return rules.length
    ? panel(
        `<h3>Yearly presents</h3>${rules
          .map((rule) => {
            const existing = addedYearlyGift(rule, year);
            return `<div class="row yearly-gift-row"><div><strong>${esc(rule.name)}</strong><small>${esc(recipients(rule.recipients))}</small></div>
      ${
        !existing || giftPhase(existing) === "backlog"
          ? btn("Add to plan", `addYearlyGift('${rule.id}','${plan.id}')`)
          : "<small>Already added this year</small>"
      }</div>`;
          })
          .join("")}`,
      )
    : "";
}

function addYearlyGift(id, occasionId) {
  const rule = S.yearlyGifts.find((item) => item.id === id && item.active);
  const plan = S.occasions.find((item) => item.id === occasionId);
  if (!rule || !plan?.date) return;
  const year = Number(plan.date.slice(0, 4));
  if (!planMatchesYearlyGift(plan, rule, year)) return;
  const existing = addedYearlyGift(rule, year);
  if (existing && giftPhase(existing) !== "backlog") return;
  if (existing) {
    existing.occasion = occasionId;
    existing.status = "Shortlisted";
  } else {
    const recipientIds = rule.recipients.filter((id) =>
      S.people.some((profile) => profile.id === id),
    );
    if (!recipientIds.length) return;
    S.gifts.push({
      id: uid(),
      name: rule.name,
      recipients: recipientIds,
      occasion: occasionId,
      status: "Shortlisted",
      method: rule.method,
      estimate: rule.estimate,
      notes: rule.notes,
      yearlyGiftId: id,
      yearlyGiftYear: year,
    });
  }
  save();
  render();
}
