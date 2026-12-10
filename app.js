const STORAGE_KEY = "fintrack_items_v1";
const BUDGET_KEY = "fintrack_budget_v1";
const INIT_KEY = "fintrack_initialized_v1";

const form = document.querySelector("#expenseForm");
const itemInput = document.querySelector("#item");
const priceInput = document.querySelector("#price");
const categorySelect = document.querySelector("#category");
const budgetInput = document.querySelector("#budgetInput");

const sumEl = document.querySelector("#sum");
const budgetStatusEl = document.querySelector("#budgetStatus");
const progressFill = document.querySelector("#progressFill");
const countStatEl = document.querySelector("#countStat");
const topCatStatEl = document.querySelector("#topCatStat");
const errEl = document.querySelector("#err");
const listEl = document.querySelector("#list");
const clearAllBtn = document.querySelector("#clearAllBtn");

let activeFilter = "Все";

// Демо-данные при самом первом открытии (чтобы витрина не выглядела пустой)
function loadItems() {
  if (!localStorage.getItem(INIT_KEY)) {
    const demo = [
      {
        id: 1,
        title: "Обед и кофе",
        price: 650,
        category: "Еда и кафе",
        date: "Сегодня, 13:20",
      },
      {
        id: 2,
        title: "Пополнение транспортной карты",
        price: 1400,
        category: "Транспорт",
        date: "Вчера, 18:45",
      },
      {
        id: 3,
        title: "Подписка на облако и связь",
        price: 890,
        category: "Дом и связь",
        date: "10 дек",
      },
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
    localStorage.setItem(INIT_KEY, "1");
    return demo;
  }
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

let expenses = loadItems();
let budget = Number(localStorage.getItem(BUDGET_KEY)) || 40000;
budgetInput.value = budget;

function formatRub(num) {
  return Math.round(num).toLocaleString("ru-RU") + " ₽";
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function showError(text) {
  errEl.textContent = text;
  errEl.classList.add("show");
}

function hideError() {
  errEl.textContent = "";
  errEl.classList.remove("show");
}

function updateSummary() {
  const total = expenses.reduce((acc, el) => acc + el.price, 0);
  sumEl.textContent = formatRub(total);
  countStatEl.textContent = expenses.length;

  const pct = budget > 0 ? Math.round((total / budget) * 100) : 0;
  budgetStatusEl.textContent = `${pct}% от лимита`;
  progressFill.style.width = Math.min(pct, 100) + "%";
  progressFill.classList.remove("warn", "over");
  if (pct >= 100) {
    progressFill.classList.add("over");
  } else if (pct >= 75) {
    progressFill.classList.add("warn");
  }

  if (expenses.length === 0) {
    topCatStatEl.textContent = "—";
    return;
  }

  const byCat = {};
  for (const el of expenses) {
    byCat[el.category] = (byCat[el.category] || 0) + el.price;
  }
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  topCatStatEl.textContent = `${topCat[0]} (${formatRub(topCat[1])})`;
}

function render() {
  updateSummary();
  listEl.innerHTML = "";

  const visible =
    activeFilter === "Все"
      ? expenses
      : expenses.filter((el) => el.category === activeFilter);

  if (visible.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent =
      expenses.length === 0
        ? "Список пуст. Добавьте первую трату выше."
        : "В этой категории пока нет расходов.";
    listEl.append(empty);
    return;
  }

  for (const item of visible) {
    const li = document.createElement("li");
    li.className = "expense-item";

    const info = document.createElement("div");
    info.className = "item-info";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = item.title;

    const meta = document.createElement("div");
    meta.className = "item-meta";

    const badge = document.createElement("span");
    badge.className = "cat-pill";
    badge.textContent = item.category;

    const date = document.createElement("span");
    date.textContent = item.date;

    meta.append(badge, date);
    info.append(title, meta);

    const right = document.createElement("div");
    right.className = "item-right";

    const price = document.createElement("span");
    price.className = "item-price";
    price.textContent = formatRub(item.price);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "del-btn";
    delBtn.title = "Удалить";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      expenses = expenses.filter((x) => x.id !== item.id);
      saveItems();
      render();
    });

    right.append(price, delBtn);
    li.append(info, right);
    listEl.append(li);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = itemInput.value.trim();
  const price = Number(priceInput.value);
  const category = categorySelect.value;

  if (!title) {
    showError("Введите название расхода.");
    itemInput.focus();
    return;
  }
  if (!price || price <= 0) {
    showError("Укажите корректную сумму больше 0 ₽.");
    priceInput.focus();
    return;
  }

  hideError();
  const now = new Date();
  const timeStr = now.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });

  expenses.unshift({
    id: Date.now(),
    title,
    price,
    category,
    date: `Сегодня, ${timeStr}`,
  });

  saveItems();
  render();
  itemInput.value = "";
  priceInput.value = "";
  itemInput.focus();
});

budgetInput.addEventListener("change", () => {
  const val = Number(budgetInput.value);
  budget = val > 0 ? val : 40000;
  budgetInput.value = budget;
  localStorage.setItem(BUDGET_KEY, String(budget));
  updateSummary();
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".filter-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.cat;
    render();
  });
});

clearAllBtn.addEventListener("click", () => {
  if (expenses.length === 0) return;
  expenses = [];
  saveItems();
  render();
});

render();
