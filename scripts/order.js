function sanitizeForSheets(value) {
  return value.trim().replace(/^[=+\-@\t\r]/, "'$&");
}

function syncSubmitButtonState(isSpecialty, hasBean, hasDrink) {
  if (!shopState.loaded || !shopState.isShopOpen) return;

  const btn = document.getElementById("submit-btn");
  if (!hasDrink) {
    btn.disabled = true;
    btn.innerText = "No Drinks Available";
    return;
  }

  const hasStandard = shopState.standardRemaining > 0;
  const hasSpecialty =
    shopState.beans.length > 0 && shopState.specialtyRemaining > 0;

  if (!hasStandard && !hasSpecialty) {
    btn.disabled = true;
    btn.innerText = "Check back tomorrow";
    return;
  }

  if (isSpecialty) {
    if (!hasSpecialty || !hasBean) {
      btn.disabled = true;
      btn.innerText =
        shopState.beans.length === 0
          ? "Specialty Currently Unavailable"
          : "Specialty Sold Out";
      return;
    }
  } else if (!hasStandard) {
    btn.disabled = true;
    btn.innerText = "Instant / Non-coffee Sold Out";
    return;
  }

  btn.disabled = false;
  btn.innerText = "Place Order";
}

function updateSummary() {
  const selectedDrink = document.querySelector('input[name="menuItem"]:checked');
  const hasDrink = Boolean(selectedDrink);
  const drinkName = hasDrink ? selectedDrink.value : "-";
  const basePrice = hasDrink
    ? parseInt(selectedDrink.getAttribute("data-price"), 10) || 0
    : 0;
  const isCoffee = hasDrink
    ? selectedDrink.getAttribute("data-category") === "coffee"
    : false;

  const coffeeTypeGroup = document.getElementById("coffee-type-group");
  const beanGroup = document.getElementById("bean-group");
  const beanSelect = document.getElementById("bean-select");
  const beanNotesEl = document.getElementById("bean-notes");
  const extraShotGroup = document.getElementById("extra-shot-group");

  coffeeTypeGroup.classList.toggle("hidden", !isCoffee);

  const checkedCoffeeType = document.querySelector(
    'input[name="coffeeType"]:checked',
  );
  const coffeeType = isCoffee
    ? checkedCoffeeType
      ? checkedCoffeeType.value
      : "Instant"
    : "";
  const isSpecialty = isCoffee && coffeeType === "Specialty";

  beanGroup.classList.toggle("hidden", !isSpecialty);
  extraShotGroup.classList.toggle("hidden", isSpecialty);

  let beanName = "";
  let beanPrice = 0;
  let beanNotes = "";
  if (isSpecialty && beanSelect && beanSelect.selectedIndex >= 0) {
    const selectedBean = beanSelect.options[beanSelect.selectedIndex];
    beanName = selectedBean.value;
    beanPrice = parseInt(selectedBean.getAttribute("data-price"), 10) || 0;
    beanNotes = selectedBean.getAttribute("data-notes") || "";
  }

  if (beanNotesEl) {
    if (isSpecialty && beanNotes) {
      beanNotesEl.innerText = beanNotes;
      beanNotesEl.classList.remove("hidden");
    } else {
      beanNotesEl.innerText = "";
      beanNotesEl.classList.add("hidden");
    }
  }

  if (isSpecialty) {
    document.querySelector('input[name="extra"][value="No"]').checked = true;
  }

  const type = document.querySelector('input[name="temp"]:checked').value;
  const container = document.querySelector(
    'input[name="container"]:checked',
  ).value;
  const extra = isSpecialty
    ? "No"
    : document.querySelector('input[name="extra"]:checked').value;
  const oat = document.querySelector('input[name="oat"]:checked').value;
  const sweetness = document.getElementById("sweetness").value;

  let finalPrice = hasDrink ? basePrice : 0;
  if (hasDrink && type === "Cold") finalPrice += 5;
  if (hasDrink && isSpecialty) finalPrice += beanPrice;
  if (hasDrink && !isSpecialty && extra === "Yes") finalPrice += 5;
  if (hasDrink && oat === "Yes") finalPrice += 5;

  document.getElementById("sum-drink").innerText = drinkName;

  const sumCoffeeRow = document.getElementById("sum-coffee-row");
  if (sumCoffeeRow) {
    sumCoffeeRow.classList.toggle("hidden", !isCoffee);
    document.getElementById("sum-coffee").innerText = isSpecialty
      ? beanName
        ? `Specialty — ${beanName}`
        : "Specialty"
      : "Instant";
  }

  document.getElementById("sum-options").innerText =
    `${type} | Sweetness: ${sweetness}`;
  document.getElementById("sum-container").innerText = container;

  const sumExtraRow = document.getElementById("sum-extra-row");
  if (sumExtraRow) {
    sumExtraRow.classList.toggle("hidden", isSpecialty);
  }
  document.getElementById("sum-extra").innerText = extra;
  document.getElementById("sum-oat").innerText = oat;
  document.getElementById("sum-total").innerText = `${finalPrice} baht`;

  syncSubmitButtonState(isSpecialty, Boolean(beanName), hasDrink);

  return {
    hasDrink,
    drinkName,
    isCoffee,
    coffeeType,
    isSpecialty,
    beanName,
    beanPrice,
    type,
    container,
    extra,
    oat,
    finalPrice,
  };
}

function clearForm() {
  document.getElementById("customer-name").value = "";
  document.getElementById("student-id").value = "";

  const firstDrink = document.querySelector('input[name="menuItem"]');
  if (firstDrink) {
    firstDrink.checked = true;
  }

  const instantRadio = document.querySelector(
    'input[name="coffeeType"][value="Instant"]',
  );
  const specialtyRadio = document.querySelector(
    'input[name="coffeeType"][value="Specialty"]',
  );
  if (instantRadio && !instantRadio.disabled) {
    instantRadio.checked = true;
  } else if (specialtyRadio && !specialtyRadio.disabled) {
    specialtyRadio.checked = true;
  }

  const beanSelect = document.getElementById("bean-select");
  if (beanSelect && beanSelect.options.length > 0) {
    beanSelect.selectedIndex = 0;
  }

  document.querySelector('input[name="temp"][value="Cold"]').checked = true;
  document.querySelector('input[name="container"][value="Bottle"]').checked =
    true;
  document.querySelector('input[name="extra"][value="No"]').checked = true;
  document.getElementById("sweetness").selectedIndex = 0;
  document.getElementById("notes").value = "";
  document.querySelector('input[name="oat"][value="No"]').checked = true;
  updateSummary();
}

async function checkSoldOut(isSpecialty) {
  try {
    const status = await fetchStockStatus();
    if (!status.isShopOpen) return true;
    if (isSpecialty) {
      if (status.specialtyRemaining !== undefined) {
        return Number(status.specialtyRemaining) <= 0;
      }
      return Boolean(status.isSoldOut);
    }
    if (status.standardRemaining !== undefined) {
      return Number(status.standardRemaining) <= 0;
    }
    return Boolean(status.isSoldOut);
  } catch (e) {
    console.error("Stock check failed, but proceeding anyway.", e);
    return false;
  }
}

async function submitOrder() {
  if (document.getElementById("hp-field").value !== "") return;

  const name = document.getElementById("customer-name").value.trim();
  const summary = updateSummary();

  if (!name) {
    alert("Please enter your name.");
    return;
  }

  if (!summary.hasDrink) {
    alert("Please select an available drink.");
    return;
  }

  const studentId = document.getElementById("student-id").value.trim();
  if (studentId && !/^[0-9]{7}$/.test(studentId)) {
    alert("Student ID must be exactly 7 numeric digits (numbers only).");
    return;
  }

  if (summary.isSpecialty && !summary.beanName) {
    alert("Please select a specialty coffee bean.");
    return;
  }

  const btn = document.getElementById("submit-btn");
  btn.innerText = "Verifying order status...";
  btn.disabled = true;

  try {
    if (await checkSoldOut(summary.isSpecialty)) {
      const categoryLabel = summary.isSpecialty
        ? "Specialty coffee"
        : "Instant / non-coffee drinks";
      alert(
        `Sorry! Someone just grabbed the last cup. ${categoryLabel} is now sold out for today.`,
      );
      window.location.reload();
      return;
    }

    const data = {
      customer: sanitizeForSheets(name),
      studentId: sanitizeForSheets(studentId),
      menuItem: summary.drinkName,
      coffeeType: summary.coffeeType,
      bean: summary.isSpecialty ? sanitizeForSheets(summary.beanName) : "",
      type: summary.type,
      container: summary.container,
      extraShot: summary.isSpecialty ? "No" : summary.extra,
      oatMilk: summary.oat,
      sweetness: document.getElementById("sweetness").value,
      notes: sanitizeForSheets(document.getElementById("notes").value),
    };

    btn.innerText = "Finalizing Order...";

    await apiFetch(SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      body: JSON.stringify(data),
    });

    alert(
      "Order sent! Thank you, " + name + ". See you tomorrow at the class!",
    );
    window.location.reload();
  } catch (e) {
    alert("Error sending order. Please try again.");
    btn.disabled = false;
    btn.innerText = "Place Order";
  }
}
