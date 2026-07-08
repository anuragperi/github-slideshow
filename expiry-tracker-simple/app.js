// Expiry Tracker — simple, dependency-free, local-only app.
// All data is stored in the browser via localStorage. No server, no build step.

(function () {
  "use strict";

  // ----- Category configuration & defaults -----
  const CATEGORIES = {
    GROCERY: { label: "Grocery", emoji: "🛒", days: [7, 3, 1], desc: "Food and perishables" },
    COSMETIC: { label: "Cosmetic", emoji: "💄", days: [30, 14, 7], desc: "Skincare, makeup, toiletries" },
    MEDICINE: { label: "Medicine", emoji: "💊", days: [90, 30, 14, 7, 3, 1], desc: "Prescriptions and OTC meds" },
    COUPON: { label: "Coupon", emoji: "🎟️", days: [14, 7, 3, 1], desc: "Vouchers and offers" },
    OTHER: { label: "Other", emoji: "📦", days: [14, 7, 3], desc: "Anything else with an expiry" },
  };
  const CATEGORY_KEYS = Object.keys(CATEGORIES);

  const STORAGE_ITEMS = "expiry_items_v1";
  const STORAGE_SETTINGS = "expiry_settings_v1";

  // ----- State -----
  let items = load(STORAGE_ITEMS, []);
  let settings = load(STORAGE_SETTINGS, defaultSettings());
  let currentTab = "ACTIVE";
  let selectedCategory = "GROCERY";

  function defaultSettings() {
    const rules = {};
    CATEGORY_KEYS.forEach((key) => {
      rules[key] = { enabled: true, days: CATEGORIES[key].days.slice() };
    });
    return { notificationsEnabled: true, notifyHour: 8, rules };
  }

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function save() {
    localStorage.setItem(STORAGE_ITEMS, JSON.stringify(items));
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  }

  // ----- Date / risk helpers -----
  function startOfDay(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }
  function daysUntil(dateStr) {
    const diff = startOfDay(dateStr) - startOfDay(new Date());
    return Math.round(diff / 86400000);
  }
  function urgency(item) {
    const d = daysUntil(item.expiryDate);
    if (d < 0) return "expired";
    if (d <= 3) return "critical";
    if (d <= 14) return "warning";
    return "ok";
  }
  function riskScore(item) {
    const d = Math.max(daysUntil(item.expiryDate), 1);
    const price = Number(item.price) || 0;
    const qty = Number(item.quantity) || 1;
    return (price * qty) / d;
  }
  function formatDaysUntil(dateStr) {
    const d = daysUntil(dateStr);
    if (d < 0) return "Expired " + Math.abs(d) + " day" + (Math.abs(d) === 1 ? "" : "s") + " ago";
    if (d === 0) return "Expires today";
    if (d === 1) return "Expires tomorrow";
    return "Expires in " + d + " days";
  }

  // ----- Reminders -----
  function dueReminders() {
    if (!settings.notificationsEnabled) return [];
    return items
      .filter((it) => it.status === "ACTIVE")
      .filter((it) => {
        const rule = settings.rules[it.category];
        if (!rule || !rule.enabled) return false;
        return rule.days.includes(daysUntil(it.expiryDate));
      })
      .sort((a, b) => riskScore(b) - riskScore(a));
  }

  // ----- Rendering -----
  const $ = (sel) => document.querySelector(sel);
  const views = {
    home: $("#view-home"),
    add: $("#view-add"),
    settings: $("#view-settings"),
  };

  function navigate(view) {
    Object.keys(views).forEach((k) => views[k].classList.toggle("hidden", k !== view));
    document.querySelectorAll("nav.bottom button").forEach((b) => {
      b.classList.toggle("active", b.dataset.nav === view);
    });
    if (view === "home") renderHome();
    if (view === "add") renderAddForm();
    if (view === "settings") renderSettings();
    window.scrollTo(0, 0);
  }

  function renderHome() {
    // Reminder banner
    const due = dueReminders();
    const banner = $("#reminder-banner");
    if (due.length) {
      banner.innerHTML =
        '<div class="banner"><strong>' + due.length + "</strong> item" +
        (due.length === 1 ? "" : "s") + " need attention today based on your notification settings.</div>";
    } else {
      banner.innerHTML = "";
    }

    // Tabs
    document.querySelectorAll(".tab").forEach((t) =>
      t.classList.toggle("active", t.dataset.tab === currentTab)
    );

    // List
    const list = $("#item-list");
    let visible = items.filter((it) => it.status === currentTab);
    if (currentTab === "ACTIVE") {
      visible.sort((a, b) => {
        const r = riskScore(b) - riskScore(a);
        if (r !== 0) return r;
        return startOfDay(a.expiryDate) - startOfDay(b.expiryDate);
      });
    } else {
      visible.sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
    }

    if (!visible.length) {
      list.innerHTML =
        '<li class="empty"><p class="title">' +
        (currentTab === "ACTIVE" ? "No active items yet" : "No used-up items") +
        '</p><p class="hint">' +
        (currentTab === "ACTIVE"
          ? "Tap Add to track your first product."
          : "Items you mark as used up will appear here.") +
        "</p></li>";
      return;
    }

    list.innerHTML = visible.map(cardHTML).join("");
  }

  function cardHTML(item) {
    const u = urgency(item);
    const cat = CATEGORIES[item.category];
    const extras = [];
    if (item.price != null && item.price !== "") extras.push("₹" + Number(item.price).toFixed(0));
    if (item.quantity != null && item.quantity !== "")
      extras.push(item.quantity + (item.quantityUnit ? " " + item.quantityUnit : ""));
    const isFinished = item.status === "FINISHED";

    return (
      '<li><article class="card ' + u + '">' +
      '<div class="meta"><span>' + cat.emoji + "</span>" +
      '<span class="cat">' + cat.label + "</span>" +
      '<span class="badge ' + u + '">' + u + "</span></div>" +
      "<h3>" + escapeHtml(item.name) + "</h3>" +
      '<p class="sub">' + formatDaysUntil(item.expiryDate) + "</p>" +
      (extras.length ? '<p class="extra">' + extras.join(" · ") + "</p>" : "") +
      '<div class="actions">' +
      (isFinished
        ? '<button class="btn btn-ghost" data-action="reactivate" data-id="' + item.id + '">Move back to active</button>'
        : '<button class="btn btn-primary" data-action="finish" data-id="' + item.id + '">Mark as used up</button>') +
      '<button class="btn btn-danger" data-action="delete" data-id="' + item.id + '">Delete</button>' +
      "</div></article></li>"
    );
  }

  function renderAddForm() {
    const grid = $("#cat-grid");
    grid.innerHTML = CATEGORY_KEYS.map((key) => {
      const c = CATEGORIES[key];
      return (
        '<button type="button" class="cat-chip' + (key === selectedCategory ? " selected" : "") +
        '" data-cat="' + key + '">' + c.emoji + " " + c.label + "</button>"
      );
    }).join("");
    $("#cat-helper").textContent = CATEGORIES[selectedCategory].desc;
    $("#add-error").classList.add("hidden");
  }

  function renderSettings() {
    $("#s-enabled").checked = settings.notificationsEnabled;

    const hourSel = $("#s-hour");
    hourSel.innerHTML = "";
    for (let h = 0; h < 24; h++) {
      const opt = document.createElement("option");
      opt.value = h;
      opt.textContent = String(h).padStart(2, "0") + ":00";
      if (h === settings.notifyHour) opt.selected = true;
      hourSel.appendChild(opt);
    }

    const container = $("#rule-sections");
    container.innerHTML = CATEGORY_KEYS.map((key) => {
      const c = CATEGORIES[key];
      const rule = settings.rules[key];
      return (
        '<div class="section">' +
        '<div class="switch-row"><h2>' + c.emoji + " " + c.label + "</h2>" +
        '<input type="checkbox" data-rule-enabled="' + key + '"' + (rule.enabled ? " checked" : "") + "></div>" +
        '<p class="helper">Default: ' + c.days.join(", ") + " days before expiry</p>" +
        '<div class="field" style="margin-top:8px;margin-bottom:0"><label>Remind me (days before, comma-separated)</label>' +
        '<input type="text" data-rule-days="' + key + '" value="' + rule.days.join(", ") + '"></div>' +
        "</div>"
      );
    }).join("");
  }

  // ----- Actions -----
  function addItem(data) {
    items.push({
      id: "it_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      category: data.category,
      name: data.name.trim(),
      expiryDate: data.expiry,
      bestBeforeDate: data.best || null,
      price: data.price !== "" ? Number(data.price) : null,
      quantity: data.qty !== "" ? Number(data.qty) : null,
      quantityUnit: data.unit ? data.unit.trim() : null,
      status: "ACTIVE",
      createdAt: Date.now(),
      finishedAt: null,
    });
    save();
  }
  function setStatus(id, status) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    it.status = status;
    it.finishedAt = status === "FINISHED" ? Date.now() : null;
    save();
  }
  function removeItem(id) {
    items = items.filter((x) => x.id !== id);
    save();
  }

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 1800);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  // ----- Notifications -----
  async function enableNotifications() {
    if (!("Notification" in window)) {
      toast("Notifications not supported here");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      toast("Notifications enabled");
      fireDueNotifications();
    } else {
      toast("Permission denied");
    }
  }
  function fireDueNotifications() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const due = dueReminders();
    if (!due.length) return;
    const top = due.slice(0, 3).map((it) => it.name).join(", ");
    new Notification("Expiry Tracker", {
      body:
        due.length +
        " item" + (due.length === 1 ? "" : "s") + " expiring soon: " + top,
      icon: "icon.svg",
    });
  }

  // ----- Event wiring -----
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", () => navigate(el.dataset.nav));
  });
  document.querySelectorAll(".tab").forEach((t) => {
    t.addEventListener("click", () => {
      currentTab = t.dataset.tab;
      renderHome();
    });
  });

  // Item list actions (event delegation)
  $("#item-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === "finish") {
      setStatus(id, "FINISHED");
      toast("Marked as used up");
    } else if (btn.dataset.action === "reactivate") {
      setStatus(id, "ACTIVE");
    } else if (btn.dataset.action === "delete") {
      if (confirm("Delete this item?")) removeItem(id);
    }
    renderHome();
  });

  // Category chips
  $("#cat-grid").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    selectedCategory = chip.dataset.cat;
    renderAddForm();
  });

  // Add form submit
  $("#add-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    const expiry = f.expiry.value;
    const errEl = $("#add-error");
    if (!name || !expiry) {
      errEl.textContent = "Please enter a name and expiry date.";
      errEl.classList.remove("hidden");
      return;
    }
    addItem({
      category: selectedCategory,
      name,
      expiry,
      best: f.best.value,
      price: f.price.value,
      qty: f.qty.value,
      unit: f.unit.value,
    });
    f.reset();
    selectedCategory = "GROCERY";
    currentTab = "ACTIVE";
    toast("Item saved");
    navigate("home");
  });

  // Settings interactions
  $("#s-enabled").addEventListener("change", (e) => {
    settings.notificationsEnabled = e.target.checked;
    save();
  });
  $("#s-hour").addEventListener("change", (e) => {
    settings.notifyHour = Number(e.target.value);
    save();
  });
  $("#s-notify").addEventListener("click", enableNotifications);
  $("#s-clear").addEventListener("click", () => {
    if (confirm("Erase ALL items and settings? This cannot be undone.")) {
      items = [];
      settings = defaultSettings();
      save();
      toast("All data erased");
      navigate("home");
    }
  });
  $("#rule-sections").addEventListener("change", (e) => {
    const en = e.target.getAttribute("data-rule-enabled");
    if (en) {
      settings.rules[en].enabled = e.target.checked;
      save();
    }
  });
  $("#rule-sections").addEventListener("blur", (e) => {
    const key = e.target.getAttribute("data-rule-days");
    if (key) {
      const days = e.target.value
        .split(",")
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !isNaN(n) && n > 0);
      settings.rules[key].days = days;
      save();
      toast("Saved");
    }
  }, true);

  // Optional service worker for offline/installability (only works when served over http/https)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // ----- Init -----
  navigate("home");
  // Nudge notifications shortly after load if already granted
  setTimeout(fireDueNotifications, 1000);
})();
