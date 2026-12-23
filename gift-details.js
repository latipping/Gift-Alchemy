function giftShopFields(gift) {
  const shops = shopList([...S.shops, gift.supplier]).sort(nameOrder.compare);
  const selectedShop = shops.findIndex(
    (shop) => shop.toLowerCase() === gift.supplier?.trim().toLowerCase(),
  );
  return `
    <label for="giftShop">Shop</label>
    ${select("giftShop", [["", "No shop selected"], ...shops.map((shop, i) => [String(i), shop]), ["new", "+ Add a shop"]], String(selectedShop))}
    <div id="newGiftShop" hidden>${field("New shop name", "giftShopName")}</div>
  `;
}

function giftDetailsFields(gift) {
  return `${giftShopFields(gift)}
    ${field("Clothing size", "clothingSize", gift.clothingSize)}
    ${field("Product code / SKU", "productCode", gift.productCode)}
    <label for="giftPhotoInput">Gift photo</label>
    <input id="giftPhotoInput" type="file" accept="image/*" aria-describedby="giftPhotoStatus">
    <p id="giftPhotoStatus" role="status" class="muted"></p>
    <img id="giftPhotoPreview" class="gift-photo" alt="Gift photo preview" hidden>
    <button type="button" id="removeGiftPhoto" class="secondary" hidden>Remove photo</button>`;
}

function setupGiftShop() {
  const shop = $("giftShop");
  shop.onchange = () => {
    $("newGiftShop").hidden = shop.value !== "new";
    if (shop.value === "new") $("giftShopName").focus();
  };
}

function setupGiftDetails(photo) {
  setupGiftShop();
  const input = $("giftPhotoInput");
  const preview = $("giftPhotoPreview");
  const remove = $("removeGiftPhoto");
  const status = $("giftPhotoStatus");
  const controls = [$("confirm"), $("scanInstead")].filter(Boolean);
  function setPhoto(value) {
    if (value) preview.src = value;
    else preview.removeAttribute("src");
    preview.hidden = remove.hidden = !value;
  }
  setPhoto(photo);
  remove.onclick = () => {
    setPhoto("");
    status.textContent = "Photo removed.";
  };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = remove.disabled = true;
    controls.forEach((button) => (button.disabled = true));
    status.textContent = "Preparing photo…";
    try {
      setPhoto(await prepareGiftPhoto(file));
      status.textContent = "Photo ready to save.";
    } catch {
      status.textContent =
        "Couldn’t add that photo. Try a smaller JPEG, PNG or WebP image.";
    } finally {
      input.value = "";
      input.disabled = remove.disabled = false;
      controls.forEach((button) => (button.disabled = false));
    }
  };
}

async function prepareGiftPhoto(file) {
  if (file.size > 25 * 1024 * 1024 || !file.type.startsWith("image/"))
    throw new Error("Unsupported photo.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    for (const edge of [768, 512, 320, 192]) {
      const scale = Math.min(
        1,
        edge / Math.max(image.naturalWidth, image.naturalHeight),
      );
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL("image/jpeg", 0.75);
      if (validGiftPhoto(photo)) return photo;
    }
    throw new Error("Photo could not be resized.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function selectedGiftShop() {
  const shop = $("giftShop");
  if (shop.value === "new") return val("giftShopName").trim();
  return shop.value ? shop.selectedOptions[0].text : "";
}

function giftDetailsValues() {
  return {
    supplier: selectedGiftShop(),
    clothingSize: val("clothingSize").trim(),
    productCode: val("productCode").trim(),
    photo: $("giftPhotoPreview").getAttribute("src") || "",
  };
}

function persistGift(gift) {
  if (val("giftShop") === "new" && !gift.supplier) {
    const shopName = $("giftShopName");
    const details = shopName.closest("details");
    if (details) details.open = true;
    shopName.required = true;
    shopName.value = "";
    shopName.reportValidity();
    return false;
  }
  const previous = {
    gifts: S.gifts,
    shops: S.shops,
    occasionCount: S.occasions.length,
  };
  const existing = S.gifts.some((item) => item.id === gift.id);
  gift.occasion = resolveOccasion(gift.occasion);
  S.gifts = existing
    ? S.gifts.map((item) => (item.id === gift.id ? gift : item))
    : [...S.gifts, gift];
  S.shops = shopList([...S.shops, gift.supplier]);
  if (!save()) {
    S.gifts = previous.gifts;
    S.shops = previous.shops;
    S.occasions.length = previous.occasionCount;
    return false;
  }
  if (page === "Gifts") giftView = giftPhase(gift);
  return gift;
}

function renderAfterGiftSave(gift) {
  render();
  if (!["Profile", "Person gifts"].includes(page)) return;
  const heading = $(`gift-title-${gift.id}`);
  if (!heading) return;
  const section = heading.closest("details");
  if (section) section.open = true;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "center" });
}
