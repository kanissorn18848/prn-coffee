const shopState = {
  isShopOpen: false,
  loaded: false,
  standardRemaining: 0,
  specialtyRemaining: 0,
  beans: [],
};

async function fetchStockStatus() {
  return apiFetch(SCRIPT_URL);
}

function applyBusinessStatus(isShopOpen) {
  const dot = document.getElementById("status-dot");
  const text = document.getElementById("status-text");
  const submitBtn = document.getElementById("submit-btn");
  const stockDisplay = document.getElementById("cups-left");

  if (isShopOpen) {
    dot.className = "dot open";
    text.innerText = "Open for order!";
    text.className = "text-open";
    submitBtn.disabled = false;
    submitBtn.innerText = "Place Order";
  } else {
    dot.className = "dot closed";
    text.innerText = "Shop is closed 🙏";
    text.className = "text-closed";
    submitBtn.disabled = true;
    submitBtn.innerText = "Orders Currently Disabled";
    stockDisplay.innerText = "We'll be back soon...";
  }
}

function renderShopHours(schedule, announcement) {
  const el = document.getElementById("shop-hours");
  if (!el) return;
  let html = "";
  if (schedule) html += `<strong>🕒 Tomorrow's Schedule</strong> ${schedule}`;
  if (announcement) {
    if (schedule) html += "<br />";
    html += `📢 <i>${announcement}</i> 🚀`;
  }
  el.innerHTML = html;
}

function populateBeans(beans) {
  const select = document.getElementById("bean-select");
  if (!select) return;
  select.innerHTML = "";

  if (!beans || beans.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.setAttribute("data-price", "0");
    opt.setAttribute("data-notes", "");
    opt.textContent = "No specialty beans available";
    select.appendChild(opt);
    return;
  }

  beans.forEach((bean) => {
    const opt = document.createElement("option");
    const price = Number(bean.price) || 0;
    opt.value = bean.name;
    opt.setAttribute("data-price", String(price));
    opt.setAttribute("data-notes", bean.notes || "");
    opt.textContent =
      price > 0 ? `${bean.name} (+${price}฿)` : `${bean.name}`;
    select.appendChild(opt);
  });
}

function setRadioOptionState(radio, labelEl, baseText, disabled, suffix) {
  radio.disabled = disabled;
  labelEl.classList.toggle("disabled-option", disabled);
  const textNode = Array.from(labelEl.childNodes).find(
    (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0,
  );
  const labelText = disabled && suffix ? ` ${baseText} (${suffix})` : ` ${baseText}`;
  if (textNode) {
    textNode.textContent = labelText;
  } else {
    labelEl.appendChild(document.createTextNode(labelText));
  }
}

function updateCoffeeAvailability() {
  const instantRadio = document.querySelector(
    'input[name="coffeeType"][value="Instant"]',
  );
  const specialtyRadio = document.querySelector(
    'input[name="coffeeType"][value="Specialty"]',
  );
  const instantLabel = document.getElementById("instant-label");
  const specialtyLabel = document.getElementById("specialty-label");
  if (!instantRadio || !specialtyRadio || !instantLabel || !specialtyLabel) {
    return;
  }

  const instantSoldOut = shopState.standardRemaining <= 0;
  const noBeans = shopState.beans.length === 0;
  const specialtySoldOut = shopState.specialtyRemaining <= 0 || noBeans;

  setRadioOptionState(
    instantRadio,
    instantLabel,
    "Instant",
    instantSoldOut,
    "Sold out",
  );
  setRadioOptionState(
    specialtyRadio,
    specialtyLabel,
    "Specialty",
    specialtySoldOut,
    noBeans ? "Unavailable" : "Sold out",
  );

  if (instantRadio.checked && instantSoldOut && !specialtySoldOut) {
    specialtyRadio.checked = true;
  } else if (specialtyRadio.checked && specialtySoldOut && !instantSoldOut) {
    instantRadio.checked = true;
  }
}

function renderStockIndicator() {
  const display = document.getElementById("cups-left");
  if (!display || !shopState.isShopOpen) return;

  const hasStandard = shopState.standardRemaining > 0;
  const hasBeans = shopState.beans.length > 0;
  const hasSpecialty = hasBeans && shopState.specialtyRemaining > 0;

  if (!hasStandard && !hasSpecialty) {
    display.innerText = "❌ Sold out for today!";
    return;
  }

  if (hasBeans || shopState.specialtyRemaining > 0) {
    const stdLine = hasStandard
      ? `☕ Instant & Non-coffee: ${shopState.standardRemaining} left`
      : `<span class="stock-sold-out">❌ Instant & Non-coffee: Sold out</span>`;
    const specLine = hasSpecialty
      ? `✨ Specialty: ${shopState.specialtyRemaining} left`
      : `<span class="stock-sold-out">❌ Specialty: ${hasBeans ? "Sold out" : "Unavailable"}</span>`;
    display.innerHTML = `<div class="stock-lines"><div>${stdLine}</div><div>${specLine}</div></div>`;
  } else {
    display.innerText = `☕ ${shopState.standardRemaining} cups left for tomorrow`;
  }
}

async function checkDailyStock() {
  try {
    const status = await fetchStockStatus();

    shopState.isShopOpen = Boolean(status.isShopOpen);
    shopState.loaded = true;
    shopState.standardRemaining =
      status.standardRemaining !== undefined
        ? Math.max(0, Number(status.standardRemaining) || 0)
        : Math.max(0, Number(status.remaining) || 0);
    shopState.specialtyRemaining =
      status.specialtyRemaining !== undefined
        ? Math.max(0, Number(status.specialtyRemaining) || 0)
        : 0;
    shopState.beans = Array.isArray(status.beans) ? status.beans : [];

    applyBusinessStatus(shopState.isShopOpen);
    renderShopHours(status.schedule, status.announcement);

    if (!shopState.isShopOpen) return;

    populateBeans(shopState.beans);
    updateCoffeeAvailability();
    renderStockIndicator();
    updateSummary();
  } catch (e) {
    console.error("Could not load stock status", e);
    shopState.isShopOpen = false;
    shopState.loaded = false;
    applyBusinessStatus(false);
    document.getElementById("cups-left").innerText = "Stock info unavailable";
  }
}
