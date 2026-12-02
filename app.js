const STORAGE_KEY = "studentStudyPlanner_v1";
const todayISO = () => new Date().toISOString().slice(0, 10);

const starterData = {
  courses: [
    { id: "c1", name: "Software Engineering" },
    { id: "c2", name: "Project Management" }
  ],
  tasks: [
    { id: "t1", title: "Read the project brief", courseId: "c2", due: todayISO(), priority: "Normal", done: false },
    { id: "t2", title: "Review JavaScript basics", courseId: "c1", due: addDays(3), priority: "High", done: false }
  ]
};

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(starterData);
  } catch {
    return structuredClone(starterData);
  }
}
let data = loadData();
let editingId = null;

const $ = (id) => document.getElementById(id);
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  render();
}
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);
}
function courseName(id) {
  return data.courses.find(c => c.id === id)?.name || "No course";
}
function render() {
  $("courseList").innerHTML = data.courses.length
    ? data.courses.map(c => `<li><span>${escapeHTML(c.name)}</span><button class="text-button" data-delete-course="${c.id}" type="button">Remove</button></li>`).join("")
    : '<li>No courses added yet.</li>';

  const selected = $("taskCourse").value;
  $("taskCourse").innerHTML = '<option value="">No course selected</option>' +
    data.courses.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join("");
  if (data.courses.some(c => c.id === selected)) $("taskCourse").value = selected;

  const filter = $("filterTasks").value;
  const visible = data.tasks.filter(t => filter === "all" || (filter === "done" ? t.done : !t.done))
    .sort((a,b) => a.due.localeCompare(b.due));
  $("taskList").innerHTML = visible.map(t => {
    const overdue = !t.done && t.due < todayISO();
    return `<article class="task-item ${t.done ? "completed" : ""}">
      <input class="task-check" type="checkbox" aria-label="Mark task complete" data-toggle="${t.id}" ${t.done ? "checked" : ""}>
      <div><div class="task-title">${escapeHTML(t.title)}</div>
        <div class="task-meta">${escapeHTML(courseName(t.courseId))} · Due ${escapeHTML(t.due)}
        <span class="pill">${escapeHTML(t.priority)}</span>
        ${overdue ? '<span class="pill overdue">Overdue</span>' : ""}</div></div>
      <div class="task-actions"><button class="small-button" data-edit="${t.id}" type="button">Edit</button><button class="small-button" data-delete-task="${t.id}" type="button">Delete</button></div>
    </article>`;
  }).join("");
  $("emptyMessage").classList.toggle("hidden", visible.length > 0);

  const total = data.tasks.length;
  const done = data.tasks.filter(t => t.done).length;
  const overdue = data.tasks.filter(t => !t.done && t.due < todayISO()).length;
  $("totalCount").textContent = total;
  $("todoCount").textContent = total - done;
  $("doneCount").textContent = done;
  $("overdueCount").textContent = overdue;
}
function resetTaskForm() {
  editingId = null;
  $("taskForm").reset();
  $("taskId").value = "";
  $("taskFormHeading").textContent = "Add a task";
  $("saveTask").textContent = "Save task";
  $("cancelEdit").classList.add("hidden");
}
$("courseForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("courseName").value.trim();
  if (!name) return;
  if (data.courses.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    alert("This course is already in your list."); return;
  }
  data.courses.push({ id: makeId(), name });
  $("courseForm").reset();
  save();
});
$("taskForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("taskTitle").value.trim();
  const due = $("taskDue").value;
  if (!title || !due) return;
  const task = { id: editingId || makeId(), title, courseId: $("taskCourse").value,
    due, priority: $("taskPriority").value, done: editingId ? (data.tasks.find(t => t.id === editingId)?.done || false) : false };
  if (editingId) data.tasks = data.tasks.map(t => t.id === editingId ? task : t);
  else data.tasks.push(task);
  resetTaskForm();
  save();
});
$("cancelEdit").addEventListener("click", resetTaskForm);
$("filterTasks").addEventListener("change", render);
$("courseList").addEventListener("click", e => {
  const id = e.target.dataset.deleteCourse;
  if (!id) return;
  if (!confirm("Remove this course? Tasks linked to it will become unassigned.")) return;
  data.courses = data.courses.filter(c => c.id !== id);
  data.tasks = data.tasks.map(t => t.courseId === id ? {...t, courseId:""} : t);
  save();
});
$("taskList").addEventListener("change", e => {
  const id = e.target.dataset.toggle;
  if (!id) return;
  data.tasks = data.tasks.map(t => t.id === id ? {...t, done:e.target.checked} : t);
  save();
});
$("taskList").addEventListener("click", e => {
  const editId = e.target.dataset.edit;
  const deleteId = e.target.dataset.deleteTask;
  if (editId) {
    const t = data.tasks.find(task => task.id === editId);
    if (!t) return;
    editingId = t.id;
    $("taskTitle").value = t.title;
    $("taskCourse").value = t.courseId || "";
    $("taskDue").value = t.due;
    $("taskPriority").value = t.priority;
    $("taskFormHeading").textContent = "Edit task";
    $("saveTask").textContent = "Update task";
    $("cancelEdit").classList.remove("hidden");
    $("taskTitle").focus();
  }
  if (deleteId && confirm("Delete this task?")) {
    data.tasks = data.tasks.filter(t => t.id !== deleteId);
    if (editingId === deleteId) resetTaskForm();
    save();
  }
});
$("resetDemo").addEventListener("click", () => {
  if (!confirm("Reset the app to its original demo data? This will replace your current local data.")) return;
  data = structuredClone(starterData);
  localStorage.removeItem(STORAGE_KEY);
  resetTaskForm();
  save();
});
render();
