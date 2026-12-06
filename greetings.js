const greetingStages = ["Need a card", "Bought", "Sent or given"];

function greetingStage(status) {
  if (["Sent or given", "Posted", "Given"].includes(status))
    return "Sent or given";
  if (["Bought", "Ready", "Written"].includes(status)) return "Bought";
  return "Need a card";
}

function greetingCardsPage() {
  const who = (card) =>
    recipients(card.recipients) || card.name || "No recipient";
  const cards = [...S.greetings].sort((a, b) =>
    nameOrder.compare(who(a), who(b)),
  );
  return `<h2>Greeting cards</h2>${btn("+ Add", "editGreetingCard()")}
    ${
      cards.length
        ? greetingStages
            .map((stage) => {
              const entries = cards.filter(
                (card) => greetingStage(card.status) === stage,
              );
              if (!entries.length) return "";
              const next =
                stage === "Need a card"
                  ? "Mark bought"
                  : stage === "Bought"
                    ? "Mark sent or given"
                    : "";
              return `<section class="panel greeting-checklist"><h3>${stage} · ${entries.length}</h3>
        <ul>${entries
          .map((card) => {
            const occasion = S.occasions.find(
              (item) => item.id === card.occasion,
            );
            return `<li>
            <div><strong>${esc(who(card))}</strong>${occasion ? `<small>${esc(occasion.name)}</small>` : ""}</div>
            <div class="row">
              ${next ? btn(next, `advanceGreeting('${card.id}')`) : ""}
              ${btn("Edit", `editGreetingCard('${card.id}')`, "secondary")}
            </div>
          </li>`;
          })
          .join("")}</ul></section>`;
            })
            .join("")
        : "<p>Add someone you want to get a card for.</p>"
    }`;
}

function editGreetingCard(id) {
  const card = S.greetings.find((item) => item.id === id);
  modal(
    card ? "Edit greeting card" : "Who needs a card?",
    `<fieldset><legend>Recipients</legend>${checks(card?.recipients)}</fieldset>
    ${
      card
        ? `<label for="greetingStatus">Status</label>${select(
            "greetingStatus",
            greetingStages.map((stage) => [stage, stage]),
            greetingStage(card.status),
          )}`
        : ""
    }
    <details ${card?.occasion ? "open" : ""}><summary>Occasion (optional)</summary>
      <label for="occ">Occasion</label>${select("occ", occOpts(), card?.occasion ?? "")}
    </details>` +
      (card
        ? `<div class="row">${btn("Delete", `deleteGreetingCard('${card.id}')`, "danger")}</div>`
        : ""),
    () => {
      const ids = selected();
      if (!ids.length) {
        alert("Choose at least one recipient.");
        return false;
      }
      const occasion = resolveOccasion(val("occ"));
      if (card) {
        Object.assign(card, {
          recipients: ids,
          occasion,
          status: val("greetingStatus"),
        });
      } else {
        for (const id of ids) {
          if (
            S.greetings.some(
              (item) =>
                item.occasion === occasion && item.recipients.includes(id),
            )
          )
            continue;
          S.greetings.push({
            id: uid(),
            name: "Greeting card",
            recipients: [id],
            occasion,
            status: greetingStages[0],
          });
        }
      }
    },
  );
}

function advanceGreeting(id) {
  const card = S.greetings.find((item) => item.id === id);
  if (!card) return;
  const next =
    greetingStages[greetingStages.indexOf(greetingStage(card.status)) + 1];
  if (!next) return;
  card.status = next;
  save();
  render();
}

function deleteGreetingCard(id) {
  if (!confirm("Remove this greeting card from the checklist?")) return;
  S.greetings = S.greetings.filter((item) => item.id !== id);
  save();
  $("modal").close();
  render();
}
