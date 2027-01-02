
const STORAGE_KEY = "kanbanTasks";

// Load saved tasks safely
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(task =>
      task &&
      typeof task.title === "string" &&
      ["todo", "progress", "done"].includes(task.status)
    );
  } catch (error) {
    console.error("Could not load tasks:", error);
    return [];
  }
}

let tasks = loadTasks();

// Save tasks to localStorage
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks:", error);
    showMessage("Could not save tasks in this browser.");
  }
}

const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskPriority = document.getElementById("taskPriority");
const searchInput = document.getElementById("searchInput");
const importBtn = document.getElementById("importBtn");
const clearBtn = document.getElementById("clearBtn");
const message = document.getElementById("message");

// Show messages
function showMessage(text) {
  message.textContent = text;
}

// Render all tasks
function renderTasks() {
  const lists = {
    todo: document.getElementById("todoList"),
    progress: document.getElementById("progressList"),
    done: document.getElementById("doneList")
  };

  Object.values(lists).forEach(list => {
    list.replaceChildren();
  });

  const searchText = searchInput.value.toLowerCase().trim();

  const visibleTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(searchText)
  );

  visibleTasks.forEach(task => {
    const card = document.createElement("article");
    card.className = "task-card";

    const heading = document.createElement("h3");
    heading.textContent = task.title;

    const priority = document.createElement("span");
    priority.className = `priority ${task.priority || "Medium"}`;
    priority.textContent = task.priority || "Medium";

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const statusSelect = document.createElement("select");
    statusSelect.setAttribute("aria-label", "Move task");

    [
      ["todo", "To Do"],
      ["progress", "In Progress"],
      ["done", "Done"]
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = task.status === value;
      statusSelect.appendChild(option);
    });

    statusSelect.addEventListener("change", () => {
      moveTask(task.id, statusSelect.value);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
      deleteTask(task.id);
    });

    actions.append(statusSelect, deleteBtn);
    card.append(heading, priority, actions);

    lists[task.status].appendChild(card);
  });

  // Update counts
  document.getElementById("todoCount").textContent =
    tasks.filter(t => t.status === "todo").length;

  document.getElementById("progressCount").textContent =
    tasks.filter(t => t.status === "progress").length;

  document.getElementById("doneCount").textContent =
    tasks.filter(t => t.status === "done").length;

  // Empty column messages
  Object.entries(lists).forEach(([status, list]) => {
    if (!list.children.length) {
      const empty = document.createElement("p");
      empty.className = "empty-message";
      empty.textContent = searchText
        ? "No matching tasks"
        : "No tasks yet";
      list.appendChild(empty);
    }
  });
}

// Add a task
taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = taskTitle.value.trim();

  if (!title) return;

  tasks.push({
    id: Date.now() + Math.random(),
    title: title,
    priority: taskPriority.value,
    status: "todo"
  });

  saveTasks();
  renderTasks();

  taskForm.reset();
  taskPriority.value = "Medium";
  showMessage("Task added successfully!");
});

// Move task
function moveTask(id, newStatus) {
  tasks = tasks.map(task =>
    task.id === id
      ? { ...task, status: newStatus }
      : task
  );

  saveTasks();
  renderTasks();
}

// Delete task
function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);

  saveTasks();
  renderTasks();
  showMessage("Task deleted successfully!");
}

// Import sample tasks from API
async function importSampleTasks() {
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";
  showMessage("");

  try {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/todos?_limit=5"
    );

    if (!response.ok) {
      throw new Error("API request failed");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid API response");
    }

    const importedTasks = data.map(item => ({
      id: Date.now() + Math.random(),
      title: item.title,
      priority: "Medium",
      status: item.completed ? "done" : "todo"
    }));

    tasks.push(...importedTasks);

    saveTasks();
    renderTasks();

    showMessage(`${importedTasks.length} sample tasks imported!`);

  } catch (error) {
    console.error("Import error:", error);
    showMessage(
      "Sorry, tasks could not be imported. Please check your internet connection and try again."
    );
  } finally {
    importBtn.disabled = false;
    importBtn.textContent = "Import Sample Tasks";
  }
}

importBtn.addEventListener("click", importSampleTasks);

// Live search
searchInput.addEventListener("input", renderTasks);

// Clear board
clearBtn.addEventListener("click", () => {
  if (!confirm("Are you sure you want to clear all tasks?")) {
    return;
  }

  tasks = [];
  saveTasks();
  renderTasks();
  showMessage("Board cleared.");
});

// Initial display
renderTasks();
// Enable drag and drop
card.draggable = true;
card.dataset.taskId = task.id;

card.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", String(task.id));
    event.dataTransfer.effectAllowed = "move";
    card.classList.add("dragging");
});

card.addEventListener("dragend", () => {
    card.classList.remove("dragging");
});
// Drag and drop functionality
document.querySelectorAll(".column").forEach(column => {

    column.addEventListener("dragover", event => {
        event.preventDefault();
        column.classList.add("drag-over");
    });

    column.addEventListener("dragleave", event => {
        if (!column.contains(event.relatedTarget)) {
            column.classList.remove("drag-over");
        }
    });

    column.addEventListener("drop", event => {
        event.preventDefault();

        column.classList.remove("drag-over");

        const taskId = event.dataTransfer.getData("text/plain");
        const newStatus = column.dataset.status;

        const task = tasks.find(t => String(t.id) === taskId);

        if (task && newStatus) {
            moveTask(task.id, newStatus);
            showMessage("Task moved successfully!");
        }
    });

});
