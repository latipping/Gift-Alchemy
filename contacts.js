function contactAddressControls() {
  return `<details class="contact-import"><summary>Use an address from Contacts</summary>
    ${
      typeof navigator.contacts?.select === "function"
        ? btn("Choose contact", "pickContactAddress()", "secondary")
        : ""
    }
    <p>On iPhone, open the person in Contacts, tap Share Contact, include their address and save the contact card to Files. Then choose it here.</p>
    <label for="contactFile">Contact card (.vcf)</label>
    <input type="file" id="contactFile" accept=".vcf,.vcard,text/vcard,text/x-vcard" onchange="importContactAddress(this)">
    <div id="contactResults"></div><p id="contactStatus" role="status"></p>
  </details>`;
}

function vCardAddresses(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
  const addresses = [];
  let cardNumber = 0;
  let inCard = false;
  for (const line of lines) {
    if (/^BEGIN:VCARD$/i.test(line.trim())) {
      inCard = true;
      cardNumber++;
      continue;
    }
    if (/^END:VCARD$/i.test(line.trim())) {
      inCard = false;
      continue;
    }
    if (!inCard) continue;
    const property =
      /^(?:[\w-]+\.)?ADR((?:;(?:"[^"]*"|[^":;]|;)*?)?):(.*)$/i.exec(line);
    if (!property) continue;
    const [, parameters, value] = property;
    const fields = (value.match(/(?:\\.|[^;\\])*(?:;|$)/g) ?? [])
      .slice(0, 7)
      .map((part) =>
        part
          .replace(/;$/, "")
          .replace(/\\([nN,;\\])/g, (_, char) =>
            /n/i.test(char) ? "\n" : char,
          )
          .trim(),
      );
    if (fields.length !== 7) continue;
    const address = fields.filter(Boolean).join("\n");
    if (!address) continue;
    const type =
      /(?:^|;)(?:TYPE=)?(HOME|WORK)(?:[,;" ]|$)/i.exec(parameters)?.[1] ??
      /TYPE="(HOME|WORK)/i.exec(parameters)?.[1];
    addresses.push({
      address,
      label: type ? type[0].toUpperCase() + type.slice(1).toLowerCase() : "",
      cardNumber,
    });
  }
  return addresses.map((entry) => ({
    address: entry.address,
    label: [cardNumber > 1 ? "Contact " + entry.cardNumber : "", entry.label]
      .filter(Boolean)
      .join(" · "),
  }));
}

let addressRequest = 0;

async function importContactAddress(input) {
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  const request = ++addressRequest;
  const status = $("contactStatus");
  $("contactResults").replaceChildren();
  try {
    if (file.size > 2 * 1024 * 1024)
      throw new Error("Choose a single contact card under 2 MB.");
    const addresses = vCardAddresses(await file.text());
    if (
      request === addressRequest &&
      status === $("contactStatus") &&
      $("modal").open
    )
      showContactAddresses(addresses);
  } catch (error) {
    if (request === addressRequest && status === $("contactStatus"))
      status.textContent = error.message;
  }
}

async function pickContactAddress() {
  const request = ++addressRequest;
  const status = $("contactStatus");
  $("contactResults").replaceChildren();
  try {
    const contacts = await navigator.contacts.select(["address"], {
      multiple: false,
    });
    if (
      request !== addressRequest ||
      status !== $("contactStatus") ||
      !$("modal").open
    )
      return;
    if (!contacts.length) return;
    const addresses = (contacts[0].address ?? [])
      .map((entry) => ({
        address: [
          ...(entry.addressLine ?? []),
          entry.dependentLocality,
          entry.city,
          entry.region,
          entry.postalCode,
          entry.country,
        ]
          .filter(Boolean)
          .join("\n"),
      }))
      .filter((entry) => entry.address);
    showContactAddresses(addresses);
  } catch (error) {
    if (
      request === addressRequest &&
      status === $("contactStatus") &&
      error.name !== "AbortError"
    ) {
      status.textContent =
        "The browser couldn’t share an address. Import a contact card instead.";
    }
  }
}

function showContactAddresses(addresses) {
  const output = $("contactResults");
  const status = $("contactStatus");
  output.replaceChildren();
  status.textContent = addresses.length
    ? "Choose the address to copy."
    : "No postal address found in this contact card.";
  for (const entry of addresses) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary contact-address-choice";
    button.textContent = [entry.label, entry.address]
      .filter(Boolean)
      .join("\n");
    button.onclick = () => {
      $("address").value = entry.address;
      output.replaceChildren();
      status.textContent = "Address copied. Save the profile to keep it.";
    };
    output.append(button);
  }
}

function useSavedRecipientAddress() {
  const ids = selected();
  const addresses = ids.map((id) =>
    S.people.find((profile) => profile.id === id)?.address?.trim(),
  );
  const status = $("savedAddressStatus");
  if (
    !addresses.length ||
    addresses.some((address) => !address || address !== addresses[0])
  ) {
    status.textContent =
      "Choose one recipient with a saved address, or recipients who share the same saved address.";
    return;
  }
  $("recordAddress").value = addresses[0];
  status.textContent = "Saved address copied.";
}
