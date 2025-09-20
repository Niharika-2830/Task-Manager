(() => {
  const STORAGE_KEY = 'task_manager_tasks_v1';
  const FILTER_KEY = 'task_manager_filter_v1';

  /** @typedef {{ id: string; title: string; completed: boolean; createdAt: number }} Task */

  const els = {
    form: document.getElementById('taskForm'),
    input: document.getElementById('taskInput'),
    list: document.getElementById('taskList'),
    empty: document.getElementById('emptyState'),
    filters: document.querySelectorAll('.filter'),
    clearCompleted: document.getElementById('clearCompleted'),
    progressFill: document.getElementById('progressFill'),
    progressPercent: document.getElementById('progressPercent'),
    completedCount: document.getElementById('completedCount'),
    totalCount: document.getElementById('totalCount'),
  };

  /** @type {Task[]} */
  let tasks = loadTasks();
  /** @type {'all'|'active'|'completed'} */
  let activeFilter = loadFilter();

  // Init
  setActiveFilterButton(activeFilter);
  render();

  // Event: Add task
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = els.input.value.trim();
    if (!title) return;
    const newTask = /** @type {Task} */ ({
      id: cryptoRandomId(),
      title,
      completed: false,
      createdAt: Date.now(),
    });
    tasks.unshift(newTask);
    els.input.value = '';
    saveTasks();
    render();
    els.input.focus();
  });

  // Event: Filters
  els.filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter');
      if (!filter || filter === activeFilter) return;
      activeFilter = /** @type {any} */ (filter);
      saveFilter();
      setActiveFilterButton(activeFilter);
      render();
    });
  });

  // Event: Clear completed
  els.clearCompleted.addEventListener('click', () => {
    const hadCompleted = tasks.some((t) => t.completed);
    if (!hadCompleted) return;
    tasks = tasks.filter((t) => !t.completed);
    saveTasks();
    render();
  });

  // Rendering
  function render() {
    const filtered = getFilteredTasks(tasks, activeFilter);
    els.list.innerHTML = '';
    if (filtered.length === 0) {
      els.empty.hidden = false;
    } else {
      els.empty.hidden = true;
      for (const task of filtered) {
        els.list.appendChild(renderTaskItem(task));
      }
    }
    updateProgress();
  }

  /**
   * @param {Task} task
   */
  function renderTaskItem(task) {
    const li = document.createElement('li');
    li.className = 'task' + (task.completed ? ' task--completed' : '');
    li.setAttribute('data-id', task.id);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task__checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Mark complete');

    const titleWrap = document.createElement('div');
    const label = document.createElement('label');
    label.className = 'task__label';
    label.textContent = task.title;

    const input = document.createElement('input');
    input.type = 'text';
    input.value = task.title;
    input.className = 'task__title-input';
    input.hidden = true;
    input.maxLength = 120;

    titleWrap.appendChild(label);
    titleWrap.appendChild(input);

    const actions = document.createElement('div');
    actions.className = 'task__actions';

    const completeBtn = document.createElement('button');
    completeBtn.className = 'btn';
    completeBtn.type = 'button';
    completeBtn.textContent = task.completed ? 'Mark as incomplete' : 'Mark as complete';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.type = 'button';
    editBtn.textContent = 'Edit';

    const delBtn = document.createElement('button');
    delBtn.className = 'btn';
    delBtn.type = 'button';
    delBtn.textContent = 'Delete';

    actions.appendChild(completeBtn);
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(checkbox);
    li.appendChild(titleWrap);
    li.appendChild(actions);

    // Handlers
    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      saveTasks();
      render();
    });

    completeBtn.addEventListener('click', () => {
      task.completed = !task.completed;
      saveTasks();
      render();
    });

    editBtn.addEventListener('click', () => {
      const isEditing = !input.hidden;
      if (!isEditing) {
        input.hidden = false;
        label.hidden = true;
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        editBtn.textContent = 'Save';
      } else {
        const newTitle = input.value.trim();
        if (newTitle) {
          task.title = newTitle;
          saveTasks();
        }
        input.hidden = true;
        label.hidden = false;
        label.textContent = task.title;
        editBtn.textContent = 'Edit';
      }
    });

    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        editBtn.click();
      } else if (ev.key === 'Escape') {
        input.value = task.title;
        input.hidden = true;
        label.hidden = false;
        editBtn.textContent = 'Edit';
      }
    });

    delBtn.addEventListener('click', () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      saveTasks();
      render();
    });

    return li;
  }

  // Progress
  function updateProgress() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    els.progressFill.style.width = `${percent}%`;
    els.progressPercent.textContent = `${percent}%`;
    els.completedCount.textContent = String(done);
    els.totalCount.textContent = String(total);
  }

  // Filters
  /** @param {Task[]} arr @param {'all'|'active'|'completed'} filter */
  function getFilteredTasks(arr, filter) {
    switch (filter) {
      case 'active':
        return arr.filter((t) => !t.completed);
      case 'completed':
        return arr.filter((t) => t.completed);
      default:
        return arr;
    }
  }

  function setActiveFilterButton(filter) {
    els.filters.forEach((btn) => {
      const isActive = btn.getAttribute('data-filter') === filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  }

  // Storage
  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error('Failed to save tasks', e);
    }
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((t) => ({
        id: String(t.id ?? cryptoRandomId()),
        title: String(t.title ?? ''),
        completed: Boolean(t.completed),
        createdAt: Number(t.createdAt ?? Date.now()),
      }));
    } catch {
      return [];
    }
  }

  function saveFilter() {
    try { localStorage.setItem(FILTER_KEY, activeFilter); } catch {}
  }
  function loadFilter() {
    try { return /** @type {any} */ (localStorage.getItem(FILTER_KEY) || 'all'); } catch { return 'all'; }
  }

  // Utils
  function cryptoRandomId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const rnd = Math.random().toString(16).slice(2);
    const ts = Date.now().toString(16);
    return `${ts}-${rnd}`;
  }
})();


