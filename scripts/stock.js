const DEFAULT_MENU = [
  {
    name: "Signature Latte",
    subtitle: "",
    emoji: "💊",
    description: "Sweetened with condensed milk for a smooth finish.",
    price: 30,
    category: "coffee",
    available: true,
  },
  {
    name: "Dark & Bold",
    subtitle: "Cortado",
    emoji: "🖤",
    description: "A strong, straightforward kick for early class.",
    price: 35,
    category: "coffee",
    available: true,
  },
  {
    name: "Thai-Style",
    subtitle: "Es Yen",
    emoji: "🍭",
    description:
      "A nostalgic, extra-creamy local favorite with a bold kick and deep sweetness.",
    price: 35,
    category: "coffee",
    available: true,
  },
  {
    name: "Morning Black",
    subtitle: "Americano",
    emoji: "☀️",
    description:
      "Pure caffeine for the early class. Clean, light, and effective. Now sweetened using Longan honey! 🍯",
    price: 20,
    category: "coffee",
    available: true,
  },
  {
    name: "The Dopamine Loop",
    subtitle: "Mocha",
    emoji: "🍫",
    description: "Our signature mocha designed for long study sessions.",
    price: 35,
    category: "coffee",
    available: true,
  },
  {
    name: "Zen-tea",
    subtitle: "Milk Green Tea",
    emoji: "🍵",
    description:
      "Ultra-smooth milk green tea infusion. Silky, aromatic, and perfectly balanced for calm concentration.",
    price: 30,
    category: "non-coffee",
    available: true,
  },
  {
    name: "Fresh Milk",
    subtitle: "",
    emoji: "🥛",
    description:
      "Pure, creamy fresh milk. A perfect non-caffeine comfort choice.",
    price: 20,
    category: "non-coffee",
    available: true,
  },
  {
    name: "Honey Milk",
    subtitle: "",
    emoji: "🍯",
    description:
      "A soothing, floral infusion of fresh milk and premium honey. Perfect for a caffeine-free brain break.",
    price: 25,
    category: "non-coffee",
    available: true,
  },
];

const shopState = {
  isShopOpen: false,
  loaded: false,
  standardRemaining: 0,
  specialtyRemaining: 0,
  beans: [],
  menu: DEFAULT_MENU.slice(),
};

function mergeMenuWithDefaults(rawMenu) {
  if (!Array.isArray(rawMenu) || rawMenu.length === 0) {
    return DEFAULT_MENU.slice();
  }
  const defaultsByName = new Map(DEFAULT_MENU.map((item) => [item.name, item]));
  return rawMenu.map((item) => {
    const fallback = defaultsByName.get(item.name) || {};
    return {
      name: item.name,
      subtitle: item.subtitle !== undefined && item.subtitle !== "" ? item.subtitle : fallback.subtitle || "",
      emoji: item.emoji || fallback.emoji || "☕",
      description: item.description || fallback.description || "",
      price: Number(item.price) || fallback.price || 0,
      category: item.category || fallback.category || "coffee",
      available: item.available !== false,
    };
  });
}

function buildDrinkCard(item, isChecked) {
  const label = document.createElement("label");
  label.className = "drink-card";

  const input = document.createElement("input");
  input.type = "radio";
  input.name = "menuItem";
  input.value = item.name;
  input.setAttribute("data-price", String(item.price));
  input.setAttribute("data-category", item.category);
  input.checked = isChecked;

  const icon = document.createElement("div");
  icon.className = "drink-icon";
  icon.textContent = item.emoji || "☕";

  const info = document.createElement("div");
  info.className = "drink-info";

  const title = document.createElement("div");
  title.className = "drink-title";
  title.textContent = item.name;
  if (item.subtitle) {
    const sub = document.createElement("span");
    sub.className = "drink-subtitle";
    sub.textContent = ` (${item.subtitle})`;
    title.appendChild(sub);
  }
  info.appendChild(title);

  if (item.description) {
    const desc = document.createElement("div");
    desc.className = "drink-desc";
    desc.textContent = item.description;
    info.appendChild(desc);
  }

  // Show the Cold price (+5฿ over base price) directly on the card
  const coldPrice = Number(item.price) + 5;
  const priceEl = document.createElement("div");
  priceEl.className = "drink-price";
  priceEl.textContent = `${coldPrice}฿`;
  info.appendChild(priceEl);

  const radioIndicator = document.createElement("span");
  radioIndicator.className = "drink-radio";
  radioIndicator.setAttribute("aria-hidden", "true");

  label.appendChild(input);
  label.appendChild(icon);
  label.appendChild(info);
  label.appendChild(radioIndicator);
  return label;
}

function renderMenuList(menuItems) {
  const container = document.getElementById("menu-list");
  if (!container) return;

  const prevSelected = document.querySelector('input[name="menuItem"]:checked');
  const prevValue = prevSelected ? prevSelected.value : null;

  const availableItems = (menuItems || []).filter((item) => item.available !== false);
  container.innerHTML = "";

  if (availableItems.length === 0) {
    const empty = document.createElement("div");
    empty.className = "menu-empty";
    empty.textContent = "No drinks are currently available.";
    container.appendChild(empty);
    return;
  }

  const selectedValue = availableItems.some((i) => i.name === prevValue)
    ? prevValue
    : availableItems[0].name;

  const coffeeItems = availableItems.filter((i) => i.category === "coffee");
  const nonCoffeeItems = availableItems.filter((i) => i.category !== "coffee");

  if (coffeeItems.length > 0) {
    const heading = document.createElement("div");
    heading.className = "menu-section-title";
    heading.textContent = "Coffee";
    container.appendChild(heading);
    coffeeItems.forEach((item) => {
      container.appendChild(buildDrinkCard(item, item.name === selectedValue));
    });
  }

  if (nonCoffeeItems.length > 0) {
    const heading = document.createElement("div");
    heading.className = "menu-section-title";
    heading.textContent = "Non-Coffee";
    container.appendChild(heading);
    nonCoffeeItems.forEach((item) => {
      container.appendChild(buildDrinkCard(item, item.name === selectedValue));
    });
  }
}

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
    shopState.menu = mergeMenuWithDefaults(status.menu);

    renderMenuList(shopState.menu);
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
