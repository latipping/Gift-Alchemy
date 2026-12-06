let printJob;
let printPageIndex = 0;

function openPrintPreview(title, html, pages, help) {
  printReturnPage = page;
  $("modal").close();
  if (printJob?.url) URL.revokeObjectURL(printJob.url);
  $("print").innerHTML = html;
  printJob = { title, pages, help };
  printPageIndex = 0;
  go("Print preview");
  preparePrintPdf(printJob);
}

function printPreview() {
  if (!printJob) return home();
  return `<h2>${esc(printJob.title)}</h2><p>${esc(printJob.help)}</p>
    <div class="row print-controls">
      ${btn("Print", "printPreparedDocument()")}
      <a id="printPdf" class="secondary print-download" download="gift-alchemy.pdf" hidden>Download PDF</a>
      ${btn("Close preview", "closePrintPreview()", "secondary")}
    </div>
    <p id="printStatus" role="status">${esc(printJob.error || (printJob.url ? "" : "Preparing PDF…"))}</p>
    <div class="row print-controls">${btn("Previous page", "showPrintPage(-1)", "secondary")}
      <span id="printPageNumber" role="status"></span>${btn("Next page", "showPrintPage(1)", "secondary")}</div>
    <canvas class="print-preview-page" id="printPreviewCanvas" aria-label="A4 print preview"></canvas>`;
}

function printPreparedDocument() {
  try {
    window.print();
  } catch {
    $("printStatus").textContent =
      "This browser couldn’t open printing. Download the PDF and print it from Files.";
  }
}

function closePrintPreview() {
  if (printJob?.url) URL.revokeObjectURL(printJob.url);
  printJob = undefined;
  $("print").replaceChildren();
  go(printReturnPage);
}

let printReturnPage = "Home";

function refreshPrintPreview() {
  const preview = $("printPreviewCanvas");
  if (!preview || !printJob) return;
  const link = $("printPdf");
  if (printJob.url) {
    link.href = printJob.url;
    link.download =
      printJob.title === "Discovery cards"
        ? "gift-alchemy-cards.pdf"
        : "gift-alchemy-calendar.pdf";
    link.hidden = false;
  }
  showPrintPage(0);
}

function showPrintPage(delta) {
  const preview = $("printPreviewCanvas");
  const pages = printJob.pages;
  printPageIndex = Math.max(
    0,
    Math.min(pages.length - 1, printPageIndex + delta),
  );
  $("printPageNumber").textContent =
    `Page ${printPageIndex + 1} of ${pages.length}`;
  const controls =
    $("printPageNumber").parentElement.querySelectorAll("button");
  controls[0].disabled = printPageIndex === 0;
  controls[1].disabled = printPageIndex === pages.length - 1;
  paintPrintPage(preview, pages[printPageIndex], 4);
}

function paintPrintPage(canvas, page, scale) {
  canvas.width = 210 * scale;
  canvas.height = 297 * scale;
  const context = canvas.getContext("2d", { alpha: false });
  context.scale(scale, scale);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 210, 297);
  context.fillStyle = "#263c34";
  if (page.calendar) paintCalendarPage(context, page.calendar);
  else paintCardPage(context, page);
}

function paintCardPage(context, page) {
  const { cards, deck, width, height, columns, back } = page;
  const inset = (210 - columns * width) / 2;
  for (const [index, card] of cards.entries()) {
    const column = index % columns;
    const x = inset + (back ? columns - column - 1 : column) * width;
    const y = 8 + Math.floor(index / columns) * height;
    if (back) {
      context.fillStyle = deck.color;
      context.fillRect(x, y, width, height);
    } else if (card.alt) {
      context.fillStyle = "#e2eddd";
      context.fillRect(x, y, width, height / 2);
      context.fillStyle = "#f5dfeb";
      context.fillRect(x, y + height / 2, width, height / 2);
      context.save();
      context.translate(x + width / 2, y + height / 4);
      printCardText(context, card.text, width, height / 2);
      context.translate(0, height / 2);
      context.rotate(Math.PI);
      printCardText(context, card.alt, width, height / 2);
      context.restore();
    } else {
      context.save();
      context.translate(x + width / 2, y + height / 2);
      context.fillStyle = "#50675b";
      context.font = "2.7px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText(deck.name, 0, -height / 2 + 4.5, width - 5);
      context.translate(0, 2);
      printCardText(context, card.text, width, height - 7);
      context.restore();
    }
    context.strokeStyle = "#555";
    context.lineWidth = 0.25;
    context.strokeRect(x, y, width, height);
  }
}

function printCardText(context, text, width, height) {
  const maxWidth = width - 5;
  let size = 4.4;
  let lines;
  do {
    context.font = `${size}px system-ui, sans-serif`;
    lines = printLines(context, text, maxWidth);
    if (lines.length * size * 1.25 <= height - 2 || size <= 2) break;
    size -= 0.3;
  } while (true);
  context.fillStyle = "#263c34";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.save();
  context.beginPath();
  context.rect(-width / 2 + 1, -height / 2 + 0.5, width - 2, height - 1);
  context.clip();
  lines.forEach((line, i) =>
    context.fillText(
      line,
      0,
      (i - (lines.length - 1) / 2) * size * 1.25,
      maxWidth,
    ),
  );
  context.restore();
}

function printLines(context, text, width) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const candidate = line ? line + " " + word : word;
    if (context.measureText(candidate).width <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const letter of word) {
      if (line && context.measureText(line + letter).width > width) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function calendarPrintPages(title, months) {
  const context = document.createElement("canvas").getContext("2d");
  const pages = [];
  let lines = [];
  let y = 22;
  function line(text, size, heading) {
    const height = size * 1.5;
    if (y + height > 285) {
      pages.push({ calendar: { title, lines } });
      lines = [];
      y = 22;
    }
    y += height;
    lines.push({ text, size, y, heading });
  }
  for (const month of months) {
    if (y > 270) {
      pages.push({ calendar: { title, lines } });
      lines = [];
      y = 22;
    }
    line(month.name, 4.5, true);
    context.font = "3.5px system-ui, sans-serif";
    for (const item of month.items.length ? month.items : ["—"]) {
      for (const wrapped of printLines(context, item, 186))
        line(wrapped, 3.5, false);
    }
    y += 2;
  }
  if (lines.length) pages.push({ calendar: { title, lines } });
  return pages;
}

function paintCalendarPage(context, calendar) {
  context.fillStyle = "#263c34";
  context.font = "bold 6px Georgia, serif";
  context.fillText(calendar.title, 10, 16, 190);
  for (const line of calendar.lines) {
    context.font = line.heading
      ? `bold ${line.size}px Georgia, serif`
      : `${line.size}px system-ui, sans-serif`;
    context.fillText(line.text, line.heading ? 10 : 13, line.y, 187);
  }
}

async function preparePrintPdf(job) {
  try {
    const images = [];
    const canvas = document.createElement("canvas");
    for (const page of job.pages) {
      if (job !== printJob) return;
      paintPrintPage(canvas, page, 7);
      const image = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!image) throw new Error("The PDF image could not be prepared.");
      images.push(image);
    }
    if (job !== printJob) return;
    job.url = URL.createObjectURL(
      a4ImagePdf(images, canvas.width, canvas.height),
    );
    if ($("printStatus")) $("printStatus").textContent = "";
  } catch {
    job.error =
      "The PDF couldn’t be prepared. You can still try your browser’s Print button.";
    if (job === printJob && $("printStatus"))
      $("printStatus").textContent = job.error;
  }
  if (job === printJob) refreshPrintPreview();
}

function a4ImagePdf(images, pixelWidth, pixelHeight) {
  // Each A4 page embeds one JPEG. All structural text is ASCII so its length is its byte count.
  const width = "595.28";
  const height = "841.89";
  const parts = ["%PDF-1.4\n"];
  const offsets = [0];
  let position = parts[0].length;
  function append(...chunks) {
    parts.push(...chunks);
    for (const chunk of chunks)
      position += typeof chunk === "string" ? chunk.length : chunk.size;
  }
  function object(id, ...chunks) {
    offsets[id] = position;
    append(`${id} 0 obj\n`, ...chunks, "\nendobj\n");
  }

  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(
    2,
    `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}] >>`,
  );
  images.forEach((image, i) => {
    const page = 3 + i * 3;
    const commands = `q\n${width} 0 0 ${height} 0 0 cm\n/Sheet Do\nQ\n`;
    object(
      page,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Sheet ${page + 1} 0 R >> >> /Contents ${page + 2} 0 R >>`,
    );
    object(
      page + 1,
      `<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>\nstream\n`,
      image,
      "\nendstream",
    );
    object(
      page + 2,
      `<< /Length ${commands.length} >>\nstream\n${commands}endstream`,
    );
  });
  const xref = position;
  append(
    `xref\n0 ${offsets.length}\n0000000000 65535 f \n`,
    offsets
      .slice(1)
      .map((offset) => String(offset).padStart(10, "0") + " 00000 n \n")
      .join(""),
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  return new Blob(parts, { type: "application/pdf" });
}
