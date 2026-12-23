// Retail EAN and UPC barcodes encode each digit as four runs totalling seven modules.
const digitRuns = [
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
const eanParity = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
];

function validRetailBarcode(code) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  const sum = [...code]
    .reverse()
    .reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

function matchBarcodeDigit(runs, allowG) {
  const module = runs.reduce((a, b) => a + b, 0) / 7;
  let best = { error: 1.3 };
  for (const [digit, pattern] of digitRuns.entries()) {
    for (const parity of allowG ? ["L", "G"] : ["L"]) {
      const widths = parity === "G" ? [...pattern].reverse() : [...pattern];
      const error = widths.reduce(
        (sum, width, i) => sum + Math.abs(runs[i] / module - Number(width)),
        0,
      );
      if (error < best.error) best = { digit, parity, error };
    }
  }
  return best.digit === undefined ? null : best;
}

function decodeBarcodeRuns(runs, start, length) {
  const half = length === 59 ? 6 : 4;
  const middle = start + 3 + 4 * half;
  const end = start + length - 3;
  const module =
    runs.slice(start, start + length).reduce((a, b) => a + b, 0) /
    (length === 59 ? 95 : 67);
  if (runs[start - 1] < module * 3 || (runs[end + 3] ?? 0) < module * 3)
    return "";
  const guards = [
    ...runs.slice(start, start + 3),
    ...runs.slice(middle, middle + 5),
    ...runs.slice(end, end + 3),
  ];
  if (guards.some((run) => Math.abs(run / module - 1) > 0.55)) return "";
  const left = [];
  const right = [];
  for (let i = 0; i < half; i++) {
    const a = start + 3 + i * 4;
    const b = middle + 5 + i * 4;
    left.push(matchBarcodeDigit(runs.slice(a, a + 4), half === 6));
    right.push(matchBarcodeDigit(runs.slice(b, b + 4), false));
  }
  if ([...left, ...right].some((digit) => !digit)) return "";
  const prefix =
    half === 6
      ? eanParity.indexOf(left.map((digit) => digit.parity).join(""))
      : "";
  if (prefix === -1) return "";
  const code =
    prefix + [...left, ...right].map((digit) => digit.digit).join("");
  return validRetailBarcode(code) ? code : "";
}

function decodeBarcodeRow(pixels) {
  if (pixels.length < 70) return "";
  let darkest = 255;
  let lightest = 0;
  for (const pixel of pixels) {
    darkest = Math.min(pixel, darkest);
    lightest = Math.max(pixel, lightest);
  }
  if (lightest - darkest < 55) return "";
  const threshold = (darkest + lightest) / 2;
  const runs = [0];
  let dark = false;
  for (const pixel of pixels) {
    const next = pixel < threshold;
    if (next !== dark) runs.push(0);
    runs[runs.length - 1]++;
    dark = next;
  }
  for (const direction of [runs, [...runs].reverse()]) {
    const blackStart = direction.length % 2 ? 1 : direction === runs ? 1 : 2;
    for (let start = blackStart; start + 43 < direction.length; start += 2) {
      for (const length of [59, 43]) {
        if (start + length >= direction.length) continue;
        const code = decodeBarcodeRuns(direction, start, length);
        if (code) return code;
      }
    }
  }
  return "";
}

function decodeBarcodeFrame(video, canvas) {
  canvas.width = Math.min(video.videoWidth, 960);
  canvas.height = Math.round(
    (video.videoHeight * canvas.width) / video.videoWidth,
  );
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  for (const position of [0.5, 0.45, 0.55, 0.4, 0.6]) {
    const { data } = context.getImageData(
      0,
      Math.floor(canvas.height * position),
      canvas.width,
      1,
    );
    const pixels = new Uint8Array(canvas.width);
    for (let i = 0; i < pixels.length; i++) {
      const index = i * 4;
      pixels[i] = (data[index] + 2 * data[index + 1] + data[index + 2]) / 4;
    }
    const code = decodeBarcodeRow(pixels);
    if (code) return code;
  }
  return "";
}

async function startPurchaseScanner() {
  const dialog = $("modal");
  const video = $("barcodeCamera");
  const status = $("barcodeStatus");
  const button = $("startBarcodeCamera");
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent =
      "Camera scanning is unavailable here. Enter the number printed under the barcode.";
    return;
  }
  button.disabled = true;
  status.textContent = "Opening camera…";
  let stream;
  let timer;
  let stopped = false;
  let detector;
  function stop() {
    stopped = true;
    clearTimeout(timer);
    stream?.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    video.hidden = true;
    button.disabled = false;
    dialog.removeEventListener("close", stop);
  }
  dialog.addEventListener("close", stop);
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (stopped || !video.isConnected || !dialog.open) return stop();
    try {
      if ("BarcodeDetector" in window)
        detector = new BarcodeDetector({
          formats: ["ean_13", "ean_8", "upc_a"],
        });
    } catch {
      // The scanline decoder also works without the browser's native barcode API.
    }
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    if (stopped) return;
    status.textContent =
      "Hold the barcode sideways across the centre of the camera.";
    const canvas = document.createElement("canvas");
    async function scan() {
      if (stopped || !video.isConnected || !dialog.open) return stop();
      let code = "";
      if (video.videoWidth && video.readyState >= 2) {
        try {
          const matches = await detector?.detect(video);
          code =
            matches?.find((item) => validRetailBarcode(item.rawValue))
              ?.rawValue ?? "";
        } catch {
          detector = undefined;
        }
        if (!code) code = decodeBarcodeFrame(video, canvas);
      }
      if (stopped || !video.isConnected || !dialog.open) return stop();
      if (code) {
        const input = $("purchaseBarcode");
        input.value = code;
        stop();
        lookupPurchaseBarcode();
      } else {
        timer = setTimeout(scan, 200);
      }
    }
    scan();
  } catch {
    if (!stopped && video.isConnected)
      status.textContent =
        "Camera unavailable. You can enter the barcode number manually.";
    stop();
  }
}

const barcodeDatabases = [
  ["Open Products Facts", "https://world.openproductsfacts.org"],
  ["Open Food Facts", "https://world.openfoodfacts.org"],
];

async function lookupPurchaseBarcode() {
  const input = $("purchaseBarcode");
  const name = $("purchaseName");
  const status = $("barcodeStatus");
  const code = input.value.replace(/\s+/g, "");
  const previous = S.gifts.find((gift) => gift.barcode === code);
  if (code && previous && !name.value.trim()) {
    name.value = previous.name;
    status.textContent = "Product name copied from a previous purchase.";
    return;
  }
  if (!validRetailBarcode(code)) {
    status.textContent = "Enter a complete retail barcode to look it up.";
    return;
  }

  const initialName = name.value;
  const button = $("lookupBarcode");
  button.disabled = true;
  status.textContent = "Looking up barcode…";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const results = await Promise.allSettled(
      barcodeDatabases.map(async ([source, origin]) => {
        const response = await fetch(
          `${origin}/api/v2/product/${code}?fields=product_name,product_name_en`,
          {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: controller.signal,
          },
        );
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("Product lookup failed.");
        const { product } = await response.json();
        const title = product?.product_name_en || product?.product_name;
        return typeof title === "string" && title.trim()
          ? { name: title.trim(), source }
          : null;
      }),
    );
    if (
      !input.isConnected ||
      !$("modal").open ||
      input.value.replace(/\s+/g, "") !== code
    )
      return;
    const result = results.find(
      (item) => item.status === "fulfilled" && item.value,
    )?.value;
    if (result) {
      if (name.value === initialName && !initialName.trim())
        name.value = result.name;
      status.textContent =
        result.name +
        " · " +
        result.source +
        ". Check it matches your product.";
    } else if (results.some((item) => item.status === "rejected")) {
      status.textContent =
        "A barcode database couldn’t be reached. You can still enter the product name manually.";
    } else {
      status.textContent = "No product found. Enter the product name manually.";
    }
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
}

function searchBarcodeOnWeb() {
  const code = val("purchaseBarcode").replace(/\s+/g, "");
  if (!/^\d{8,14}$/.test(code)) {
    $("barcodeStatus").textContent = "Scan or enter the barcode number first.";
    return;
  }
  const query = encodeURIComponent('"' + code + '"');
  window.open(
    "https://www.google.com/search?q=" + query,
    "_blank",
    "noopener,noreferrer",
  );
}

function scanGiftButton(occasionId = "", recipientId = "") {
  return btn(
    "Scan barcode",
    `recordPurchase('${occasionId}','${recipientId}')`,
    "secondary",
  );
}

function recordPurchase(
  occasionId = "",
  recipientId = "",
  draft = {},
  afterSave = render,
) {
  const occasion =
    S.occasions.find((item) => item.id === occasionId) ??
    automaticOccasion(occasionId);
  const preset =
    draft.recipients ??
    (recipientId ? [recipientId] : singlePlanRecipient(occasionId));
  modal(
    "Record a bought gift",
    `${occasion ? `<p>${esc(occasion.name)}</p>` : ""}
    <label for="purchaseBarcode">Barcode</label><input id="purchaseBarcode" inputmode="numeric" pattern="[0-9]*" value="${esc(draft.barcode)}">
    <div class="row barcode-actions"><button type="button" id="startBarcodeCamera" class="secondary" autofocus onclick="startPurchaseScanner()">Scan with camera</button>
    <button type="button" id="lookupBarcode" class="secondary" onclick="lookupPurchaseBarcode()">Look up barcode</button>
    <button type="button" class="secondary" onclick="searchBarcodeOnWeb()">Search web</button></div>
    <video id="barcodeCamera" class="barcode-camera" autoplay playsinline muted hidden></video>
    <p id="barcodeStatus" role="status"></p>` +
      field("Product name", "purchaseName", draft.name) +
      `<fieldset><legend>Who is it for?</legend>${checks(preset)}</fieldset>` +
      (!occasion
        ? `<label for="purchaseOccasion">Occasion (optional)</label>${select("purchaseOccasion", occOpts())}`
        : "") +
      field("Price paid (£)", "purchasePrice", draft.actual, "number") +
      field("Shop", "purchaseShop", draft.supplier) +
      (draft.notes ? area("Notes", "purchaseNotes", draft.notes) : ""),
    () => {
      const name = val("purchaseName").trim();
      const barcode = val("purchaseBarcode").replace(/\s+/g, "");
      const people = selected();
      const price = val("purchasePrice");
      if (
        !name ||
        !people.length ||
        (barcode && !/^\d{8,14}$/.test(barcode)) ||
        $("purchasePrice").validity.badInput ||
        (price !== "" && Number(price) < 0)
      ) {
        $("barcodeStatus").textContent =
          "Enter a product name and choose a recipient. Any barcode must have 8–14 digits and any price must be zero or more.";
        return false;
      }
      S.gifts.push({
        ...draft,
        id: uid(),
        name,
        barcode,
        recipients: people,
        occasion: resolveOccasion(occasion?.id || val("purchaseOccasion")),
        status: "Received / made",
        method: "Buy",
        actual: price,
        supplier: val("purchaseShop").trim(),
        notes: val("purchaseNotes"),
      });
      if (page === "Presents") giftView = "history";
    },
    "Save",
    afterSave,
  );
  $("purchasePrice").step = "0.01";
  startPurchaseScanner();
}
