const STORAGE_KEY = "gsmst_assignment_tracker_v2";
const THEME_KEY = "gsmst_assignment_theme_v1";

// ---------- DOM (assignments) ----------
const form = document.getElementById("assignmentForm");
const classSelectEl = document.getElementById("classSelect");
const titleEl = document.getElementById("title");
const dueEl = document.getElementById("due");
const dueTimeEl = document.getElementById("dueTime");
const notesEl = document.getElementById("notes");

const todoBody = document.getElementById("todoBody");
const doneBody = document.getElementById("doneBody");
const todoEmpty = document.getElementById("todoEmpty");
const doneEmpty = document.getElementById("doneEmpty");

const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const clearAllBtn = document.getElementById("clearAllBtn");

const filterClassEl = document.getElementById("filterClass");
const hidePastDueEl = document.getElementById("hidePastDue");
const sortModeEl = document.getElementById("sortMode");

// ---------- DOM (appearance) ----------
const appearanceBtn = document.getElementById("appearanceBtn");
const appearancePanel = document.getElementById("appearancePanel");
const appearanceBackdrop = document.getElementById("appearanceBackdrop");
const closeAppearanceBtn = document.getElementById("closeAppearanceBtn");
const swatches = Array.from(document.querySelectorAll(".swatch"));
const reduceMotionEl = document.getElementById("reduceMotion");
const resetThemeBtn = document.getElementById("resetThemeBtn");

// ---------- DOM (classes modal) ----------
const manageClassesBtn = document.getElementById("manageClassesBtn");
const classesBackdrop = document.getElementById("classesBackdrop");
const classesPanel = document.getElementById("classesPanel");
const closeClassesBtn = document.getElementById("closeClassesBtn");
const classForm = document.getElementById("classForm");
const classNameEl = document.getElementById("className");
const classCodeEl = document.getElementById("classCode");
const classColorEl = document.getElementById("classColor");
const classesBody = document.getElementById("classesBody");
const classesEmpty = document.getElementById("classesEmpty");

// ---------- DOM (edit modal) ----------
const editBackdrop = document.getElementById("editBackdrop");
const editPanel = document.getElementById("editPanel");
const closeEditBtn = document.getElementById("closeEditBtn");
const editForm = document.getElementById("editForm");
const editIdEl = document.getElementById("editId");
const editListEl = document.getElementById("editList");
const editClassEl = document.getElementById("editClass");
const editTitleEl = document.getElementById("editTitle");
const editDueEl = document.getElementById("editDue");
const editDueTimeEl = document.getElementById("editDueTime");
const editNotesEl = document.getElementById("editNotes");

// ---------- State ----------
let state = loadState();
let theme = loadTheme();
applyTheme(theme);
highlightSelectedSwatch(theme.accent);

// If no classes exist, seed with a couple examples so it isn't empty for friends
if (!state.classes || state.classes.length === 0) {
  state.classes = [
    { id: uid(), name: "AP CSA", code: "CSA", color: "#000000" },
    { id: uid(), name: "AP Bio", code: "BIO", color: "#1db954" },
    { id: uid(), name: "Misc", code: "MISC", color: "#e9eefb" }
  ];
  saveState();
}

syncClassDropdowns();
render();
renderClasses();

// ---------- Storage ----------
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { todo: [], done: [], classes: [] };
    const parsed = JSON.parse(raw);
    return {
      todo: Array.isArray(parsed.todo) ? parsed.todo : [],
      done: Array.isArray(parsed.done) ? parsed.done : [],
      classes: Array.isArray(parsed.classes) ? parsed.classes : []
    };
  } catch {
    return { todo: [], done: [], classes: [] };
  }
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- IDs ----------
function uid() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

// ---------- Dates ----------
function normalizeDueISO(dueDate, dueTime) {
  const time = dueTime && dueTime.trim() ? dueTime : "23:59";
  const dt = new Date(`${dueDate}T${time}:00`);
  return dt.toISOString();
}
function splitISOToInputs(dueISO) {
  const d = new Date(dueISO);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
}
function formatDue(dueISO) {
  const dt = new Date(dueISO);
  const dateStr = dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const timeStr = dt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return { dateStr, timeStr };
}
function dueBadge(dueISO) {
  const now = new Date();
  const due = new Date(dueISO);

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diffDays = Math.round((dueStart - todayStart) / (1000 * 60 * 60 * 24));

  if (due < now) return { text: "OVERDUE", cls: "overdue" };
  if (diffDays === 0) return { text: "DUE TODAY", cls: "today" };
  if (diffDays === 1) return { text: "DUE TOMORROW", cls: "soon" };
  if (diffDays <= 7) return { text: `DUE IN ${diffDays} DAYS`, cls: "soon" };
  return { text: "", cls: "" };
}

// ---------- Classes ----------
function getClassById(id) {
  return state.classes.find(c => c.id === id) || null;
}

function syncClassDropdowns() {
  // Build <option> list for class selects + filter
  const opts = state.classes
    .slice()
    .sort((a,b) => a.name.localeCompare(b.name))
    .map(c => ({ value: c.id, label: `${c.name} (${c.code})` }));

  // classSelect
  classSelectEl.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select...";
  placeholder.disabled = true;
  placeholder.selected = true;
  classSelectEl.appendChild(placeholder);

  opts.forEach(o => {
    const op = document.createElement("option");
    op.value = o.value;
    op.textContent = o.label;
    classSelectEl.appendChild(op);
  });

  // editClass
  editClassEl.innerHTML = "";
  opts.forEach(o => {
    const op = document.createElement("option");
    op.value = o.value;
    op.textContent = o.label;
    editClassEl.appendChild(op);
  });

  // filterClass
  const currentFilter = filterClassEl.value || "ALL";
  filterClassEl.innerHTML = "";
  const all = document.createElement("option");
  all.value = "ALL";
  all.textContent = "All classes";
  filterClassEl.appendChild(all);

  opts.forEach(o => {
    const op = document.createElement("option");
    op.value = o.value;
    op.textContent = o.label;
    filterClassEl.appendChild(op);
  });

  // restore filter if possible
  filterClassEl.value = currentFilter;
  if (![...filterClassEl.options].some(x => x.value === currentFilter)) {
    filterClassEl.value = "ALL";
  }
}

function classPill(classId) {
  const c = getClassById(classId);
  const label = c ? c.code : "???";
  const name = c ? c.name : "Unknown class";
  const color = c ? c.color : "#888888";

  const pill = document.createElement("span");
  pill.className = "subject-pill";
  pill.title = name;

  const dot = document.createElement("span");
  dot.className = "subject-dot";
  dot.style.background = color;

  const text = document.createElement("span");
  text.textContent = label;

  pill.appendChild(dot);
  pill.appendChild(text);
  return pill;
}

// ---------- Sorting ----------
function sortTodo(list) {
  const mode = sortModeEl.value;

  const byDue = (a,b) => new Date(a.dueISO) - new Date(b.dueISO);
  const byCreatedDesc = (a,b) => (b.createdAt ?? 0) - (a.createdAt ?? 0);
  const byClass = (a,b) => {
    const ac = getClassById(a.classId)?.name ?? "Unknown";
    const bc = getClassById(b.classId)?.name ?? "Unknown";
    const diff = ac.localeCompare(bc);
    return diff !== 0 ? diff : byDue(a,b);
  };
  const byPinned = (a,b) => (b.pinned === true) - (a.pinned === true);

  if (mode === "DUE") return list.sort(byDue);
  if (mode === "CLASS") return list.sort(byClass);
  if (mode === "CREATED") return list.sort(byCreatedDesc);
  // default: PIN_DUE
  return list.sort((a,b) => {
    const p = byPinned(a,b);
    return p !== 0 ? p : byDue(a,b);
  });
}

// ---------- Render ----------
function render() {
  const filter = filterClassEl.value;
  const hidePastDue = hidePastDueEl.checked;

  todoBody.innerHTML = "";
  doneBody.innerHTML = "";

  const now = new Date();

  const todoFiltered = state.todo.filter(item => {
    if (filter !== "ALL" && item.classId !== filter) return false;
    if (hidePastDue && new Date(item.dueISO) < now) return false;
    return true;
  });

  sortTodo(todoFiltered);

  todoFiltered.forEach(item => todoBody.appendChild(renderRow(item, "todo")));

  const doneFiltered = state.done.filter(item => {
    if (filter !== "ALL" && item.classId !== filter) return false;
    return true;
  });

  doneFiltered.sort((a,b) => new Date(b.completedAt ?? 0) - new Date(a.completedAt ?? 0));
  doneFiltered.forEach(item => doneBody.appendChild(renderRow(item, "done")));

  todoEmpty.style.display = todoFiltered.length ? "none" : "block";
  doneEmpty.style.display = doneFiltered.length ? "none" : "block";
}

function renderRow(item, listType) {
  const tr = document.createElement("tr");

  const tdClass = document.createElement("td");
  tdClass.appendChild(classPill(item.classId));

  const tdTitle = document.createElement("td");
  tdTitle.textContent = item.title;

  const tdDue = document.createElement("td");
  const dueBox = document.createElement("div");
  dueBox.className = "due";

  const { dateStr, timeStr } = formatDue(item.dueISO);
  const dateLine = document.createElement("span");
  dateLine.className = "date";
  dateLine.textContent = `${dateStr} • ${timeStr}`;

  const badgeInfo = dueBadge(item.dueISO);
  const badge = document.createElement("span");
  badge.className = `badge ${badgeInfo.cls}`;
  badge.textContent = badgeInfo.text;

  dueBox.appendChild(dateLine);
  if (badgeInfo.text) dueBox.appendChild(badge);
  tdDue.appendChild(dueBox);

  const tdNotes = document.createElement("td");
  tdNotes.textContent = item.notes || "";

  const tdActions = document.createElement("td");
  const actionWrap = document.createElement("div");
  actionWrap.className = "row-actions";

  // Pin toggle (works in both lists)
  const pinBtn = document.createElement("button");
  pinBtn.className = "btn";
  pinBtn.type = "button";
  pinBtn.textContent = item.pinned ? "Unpin" : "Pin";
  pinBtn.title = "Pin keeps it at the top";
  pinBtn.addEventListener("click", () => togglePin(item.id, listType));
  actionWrap.appendChild(pinBtn);

  // Edit (both lists)
  const editBtn = document.createElement("button");
  editBtn.className = "btn";
  editBtn.type = "button";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => openEdit(item.id, listType));
  actionWrap.appendChild(editBtn);

  if (listType === "todo") {
    const completeBtn = document.createElement("button");
    completeBtn.className = "btn btn-primary";
    completeBtn.type = "button";
    completeBtn.textContent = "Complete";
    completeBtn.addEventListener("click", () => markComplete(item.id));

    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger";
    delBtn.type = "button";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteItem(item.id, "todo"));

    actionWrap.appendChild(completeBtn);
    actionWrap.appendChild(delBtn);
  } else {
    const restoreBtn = document.createElement("button");
    restoreBtn.className = "btn btn-primary";
    restoreBtn.type = "button";
    restoreBtn.textContent = "Restore";
    restoreBtn.addEventListener("click", () => restoreItem(item.id));

    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger";
    delBtn.type = "button";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteItem(item.id, "done"));

    actionWrap.appendChild(restoreBtn);
    actionWrap.appendChild(delBtn);
  }

  tdActions.appendChild(actionWrap);

  tr.appendChild(tdClass);
  tr.appendChild(tdTitle);
  tr.appendChild(tdDue);
  tr.appendChild(tdNotes);
  tr.appendChild(tdActions);

  return tr;
}

// ---------- Assignment Actions ----------
function addAssignment(classId, title, dueDate, dueTime, notes) {
  const dueISO = normalizeDueISO(dueDate, dueTime);

  state.todo.push({
    id: uid(),
    classId,
    title: title.trim(),
    dueISO,
    notes: notes.trim(),
    pinned: false,
    createdAt: Date.now()
  });

  saveState();
  render();
}

function markComplete(id) {
  const idx = state.todo.findIndex(x => x.id === id);
  if (idx === -1) return;

  const [item] = state.todo.splice(idx, 1);
  item.completedAt = Date.now();
  state.done.push(item);

  saveState();
  render();
}

function restoreItem(id) {
  const idx = state.done.findIndex(x => x.id === id);
  if (idx === -1) return;

  const [item] = state.done.splice(idx, 1);
  state.todo.push(item);

  saveState();
  render();
}

function deleteItem(id, listName) {
  const list = listName === "todo" ? state.todo : state.done;
  const idx = list.findIndex(x => x.id === id);
  if (idx === -1) return;

  list.splice(idx, 1);
  saveState();
  render();
}

function togglePin(id, listName) {
  const list = listName === "todo" ? state.todo : state.done;
  const item = list.find(x => x.id === id);
  if (!item) return;

  item.pinned = !item.pinned;
  saveState();
  render();
}

function clearCompleted() {
  state.done = [];
  saveState();
  render();
}

function clearAll() {
  state = { todo: [], done: [], classes: [] };
  saveState();
  location.reload();
}

// ---------- Classes UI ----------
function renderClasses() {
  classesBody.innerHTML = "";
  const classesSorted = state.classes.slice().sort((a,b) => a.name.localeCompare(b.name));

  classesSorted.forEach(c => {
    const tr = document.createElement("tr");

    const tdColor = document.createElement("td");
    const dot = document.createElement("span");
    dot.className = "subject-dot";
    dot.style.background = c.color;
    tdColor.appendChild(dot);

    const tdName = document.createElement("td");
    tdName.textContent = c.name;

    const tdCode = document.createElement("td");
    tdCode.textContent = c.code;

    const tdActions = document.createElement("td");
    const wrap = document.createElement("div");
    wrap.className = "row-actions";

    const del = document.createElement("button");
    del.className = "btn btn-danger";
    del.type = "button";
    del.textContent = "Delete";
    del.addEventListener("click", () => {
      const ok = confirm(`Delete class "${c.name}"? Assignments will keep their data but show "Unknown class".`);
      if (!ok) return;
      state.classes = state.classes.filter(x => x.id !== c.id);
      saveState();
      syncClassDropdowns();
      render();
      renderClasses();
    });

    wrap.appendChild(del);
    tdActions.appendChild(wrap);

    tr.appendChild(tdColor);
    tr.appendChild(tdName);
    tr.appendChild(tdCode);
    tr.appendChild(tdActions);
    classesBody.appendChild(tr);
  });

  classesEmpty.style.display = state.classes.length ? "none" : "block";
}

function openClasses() {
  classesBackdrop.hidden = false;
  classesPanel.hidden = false;
  requestAnimationFrame(() => {
    classesBackdrop.classList.add("show");
    classesPanel.classList.add("show");
  });
}

function closeClasses() {
  classesBackdrop.classList.remove("show");
  classesPanel.classList.remove("show");
  setTimeout(() => {
    classesBackdrop.hidden = true;
    classesPanel.hidden = true;
  }, 170);
}

// ---------- Edit UI ----------
function openEdit(id, listName) {
  const list = listName === "todo" ? state.todo : state.done;
  const item = list.find(x => x.id === id);
  if (!item) return;

  editIdEl.value = id;
  editListEl.value = listName;

  editClassEl.value = item.classId;
  editTitleEl.value = item.title;

  const { date, time } = splitISOToInputs(item.dueISO);
  editDueEl.value = date;
  editDueTimeEl.value = time;

  editNotesEl.value = item.notes || "";

  editBackdrop.hidden = false;
  editPanel.hidden = false;

  requestAnimationFrame(() => {
    editBackdrop.classList.add("show");
    editPanel.classList.add("show");
  });
}

function closeEdit() {
  editBackdrop.classList.remove("show");
  editPanel.classList.remove("show");
  setTimeout(() => {
    editBackdrop.hidden = true;
    editPanel.hidden = true;
  }, 170);
}

// ---------- Theme ----------
function loadTheme() {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (!raw) return { accent: "#00f5ff", reduceMotion: false };
    const parsed = JSON.parse(raw);
    return {
      accent: typeof parsed.accent === "string" ? parsed.accent : "#00f5ff",
      reduceMotion: !!parsed.reduceMotion
    };
  } catch {
    return { accent: "#00f5ff", reduceMotion: false };
  }
}
function saveTheme() {
  localStorage.setItem(THEME_KEY, JSON.stringify(theme));
}
function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
  const r = parseInt(full.slice(0,2), 16);
  const g = parseInt(full.slice(2,4), 16);
  const b = parseInt(full.slice(4,6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
function applyTheme(t) {
  const root = document.documentElement;
  root.style.setProperty("--accent", t.accent);
  root.style.setProperty("--accentSoft", hexToRgba(t.accent, 0.18));
  root.style.setProperty("--accentGlow", hexToRgba(t.accent, 0.32));
  root.style.setProperty("--accentEdge", hexToRgba(t.accent, 0.22));
  root.classList.toggle("reduce-motion", t.reduceMotion);
  reduceMotionEl.checked = t.reduceMotion;
}
function highlightSelectedSwatch(accent) {
  swatches.forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.accent.toLowerCase() === accent.toLowerCase());
  });
}

function openAppearance() {
  appearanceBackdrop.hidden = false;
  appearancePanel.hidden = false;
  requestAnimationFrame(() => {
    appearanceBackdrop.classList.add("show");
    appearancePanel.classList.add("show");
  });
}
function closeAppearance() {
  appearanceBackdrop.classList.remove("show");
  appearancePanel.classList.remove("show");
  setTimeout(() => {
    appearanceBackdrop.hidden = true;
    appearancePanel.hidden = true;
  }, 170);
}

// ---------- Events ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const classId = classSelectEl.value;
  const title = titleEl.value;
  const dueDate = dueEl.value;
  const dueTime = dueTimeEl.value;
  const notes = notesEl.value;

  if (!classId || !title.trim() || !dueDate) return;

  addAssignment(classId, title, dueDate, dueTime, notes);

  titleEl.value = "";
  dueEl.value = "";
  dueTimeEl.value = "";
  notesEl.value = "";
  titleEl.focus();
});

clearCompletedBtn.addEventListener("click", clearCompleted);
clearAllBtn.addEventListener("click", () => {
  const ok = confirm("Clear EVERYTHING (assignments + completed + classes)?");
  if (ok) clearAll();
});

filterClassEl.addEventListener("change", render);
hidePastDueEl.addEventListener("change", render);
sortModeEl.addEventListener("change", render);

// Appearance
appearanceBtn.addEventListener("click", () => {
  const isOpen = !appearancePanel.hidden;
  isOpen ? closeAppearance() : openAppearance();
});
closeAppearanceBtn.addEventListener("click", closeAppearance);
appearanceBackdrop.addEventListener("click", closeAppearance);

swatches.forEach(btn => {
  btn.addEventListener("click", () => {
    theme.accent = btn.dataset.accent;
    saveTheme();
    applyTheme(theme);
    highlightSelectedSwatch(theme.accent);
  });
});
reduceMotionEl.addEventListener("change", () => {
  theme.reduceMotion = reduceMotionEl.checked;
  saveTheme();
  applyTheme(theme);
});
resetThemeBtn.addEventListener("click", () => {
  theme = { accent: "#00f5ff", reduceMotion: false };
  saveTheme();
  applyTheme(theme);
  highlightSelectedSwatch(theme.accent);
});

// Classes modal
manageClassesBtn.addEventListener("click", openClasses);
closeClassesBtn.addEventListener("click", closeClasses);
classesBackdrop.addEventListener("click", closeClasses);

classForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = classNameEl.value.trim();
  const code = classCodeEl.value.trim().toUpperCase();
  const color = classColorEl.value;

  if (!name || !code) return;

  state.classes.push({ id: uid(), name, code, color });
  saveState();
  syncClassDropdowns();
  render();
  renderClasses();

  classNameEl.value = "";
  classCodeEl.value = "";
  classColorEl.value = theme.accent;
  classNameEl.focus();
});

// Edit modal
closeEditBtn.addEventListener("click", closeEdit);
editBackdrop.addEventListener("click", closeEdit);

editForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = editIdEl.value;
  const listName = editListEl.value;

  const list = listName === "todo" ? state.todo : state.done;
  const item = list.find(x => x.id === id);
  if (!item) return;

  item.classId = editClassEl.value;
  item.title = editTitleEl.value.trim();
  item.dueISO = normalizeDueISO(editDueEl.value, editDueTimeEl.value);
  item.notes = editNotesEl.value.trim();

  saveState();
  render();
  closeEdit();
});

// Escape closes any open panels
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!appearancePanel.hidden) closeAppearance();
  if (!classesPanel.hidden) closeClasses();
  if (!editPanel.hidden) closeEdit();
});
