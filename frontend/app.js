const API_URL = 'http://localhost:3000/api';

const state = {
  view: 'mi-dia',
  categories: [],
  categoryEditId: null,
  filters: {
    busqueda: '',
    prioridad: '',
    categoria: '',
    vencidas: false,
    orden: 'fecha_limite'
  }
};

const elements = {
  title: document.querySelector('#view-title'),
  summaryCards: document.querySelector('#summary-cards'),
  summaryProgress: document.querySelector('#summary-progress'),
  viewContent: document.querySelector('#view-content'),
  noticeRegion: document.querySelector('#notice-region'),
  searchInput: document.querySelector('#search-input'),
  priorityFilter: document.querySelector('#priority-filter'),
  categoryFilter: document.querySelector('#category-filter'),
  orderFilter: document.querySelector('#order-filter'),
  overdueFilter: document.querySelector('#overdue-filter'),
  taskForm: document.querySelector('#task-form'),
  taskFormTitle: document.querySelector('#task-form-title'),
  taskId: document.querySelector('#task-id'),
  taskTitle: document.querySelector('#task-title'),
  taskDescription: document.querySelector('#task-description'),
  taskPriority: document.querySelector('#task-priority'),
  taskDate: document.querySelector('#task-date'),
  taskCategory: document.querySelector('#task-category'),
  taskImportant: document.querySelector('#task-important'),
  clearFormButton: document.querySelector('#clear-form-button'),
  newTaskButton: document.querySelector('#new-task-button'),
  confirmModal: document.querySelector('#confirm-modal'),
  confirmMessage: document.querySelector('#confirm-message'),
  confirmCancel: document.querySelector('#confirm-cancel'),
  confirmAccept: document.querySelector('#confirm-accept')
};

const viewTitles = {
  'mi-dia': 'Mi dia',
  todas: 'Todas las tareas',
  pendientes: 'Pendientes',
  completadas: 'Completadas',
  importantes: 'Importantes',
  categorias: 'Categorias',
  restaurar: 'Restaurar registros'
};

function showLoading() {
  elements.viewContent.innerHTML = `
    <div class="loading-state" aria-label="Cargando">
      <div class="loading-line"></div>
      <div class="loading-line"></div>
      <div class="loading-line short"></div>
    </div>
  `;
}

function showNotice(message, type = 'success') {
  const notice = document.createElement('div');
  notice.className = `notice ${type === 'error' ? 'error' : ''}`;
  notice.textContent = message;
  elements.noticeRegion.replaceChildren(notice);
  window.setTimeout(() => {
    if (notice.parentElement) notice.remove();
  }, 4200);
}

function formatDate(value) {
  if (!value) return 'Sin fecha';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-DO', { year: 'numeric', month: 'short', day: 'numeric' });
}

function dateInputValue(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function isOverdue(task) {
  if (!task.fecha_limite || task.estado === 'COMPLETADA') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${String(task.fecha_limite).slice(0, 10)}T00:00:00`);
  return due < today;
}

async function request(path, options = {}) {
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options
  };

  const response = await fetch(`${API_URL}${path}`, config);
  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.error || payload?.message || 'El servidor no respondio como se esperaba.';
    throw new Error(message);
  }

  return payload;
}

function queryFromFilters(extra = {}) {
  const params = new URLSearchParams();
  const merged = { ...state.filters, ...extra };
  if (merged.estado) params.set('estado', merged.estado);
  if (merged.importante) params.set('importante', merged.importante);
  if (merged.busqueda) params.set('busqueda', merged.busqueda);
  if (merged.prioridad) params.set('prioridad', merged.prioridad);
  if (merged.categoria) params.set('categoria', merged.categoria);
  if (merged.vencidas) params.set('vencidas', 'true');
  if (merged.orden) params.set('orden', merged.orden);
  const query = params.toString();
  return query ? `?${query}` : '';
}

async function loadCategories() {
  state.categories = await request('/categorias');
  renderCategoryOptions();
}

function renderCategoryOptions() {
  const options = state.categories
    .map((category) => `<option value="${category.id}">${escapeHtml(category.nombre)}</option>`)
    .join('');
  elements.categoryFilter.innerHTML = `<option value="">Todas</option>${options}`;
  elements.taskCategory.innerHTML = `<option value="">Sin categoria</option>${options}`;
}

async function loadSummary() {
  const summary = await request('/resumen');
  renderSummary(summary);
}

function renderSummary(summary) {
  const cards = [
    ['Total', summary.total],
    ['Pendientes', summary.pendientes],
    ['Completadas', summary.completadas],
    ['Vencidas', summary.vencidas]
  ];

  elements.summaryCards.innerHTML = cards
    .map(([label, value]) => `<article class="summary-card"><span>${label}</span><strong>${value}</strong></article>`)
    .join('');

  elements.summaryProgress.style.width = `${summary.porcentaje_completado}%`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}


function taskCard(task) {
  const late = isOverdue(task);
  const category = task.categoria_nombre
    ? `<span class="badge" style="border-color:${escapeHtml(task.categoria_color || '#ded8ce')}">${escapeHtml(task.categoria_nombre)}</span>`
    : '<span class="badge">Sin categoria</span>';

  return `
    <article class="task-card ${task.importante ? 'important' : ''} ${task.estado === 'COMPLETADA' ? 'completed' : ''}" data-task-id="${task.id}">
      <div class="task-main">
        <div>
          <h3>${escapeHtml(task.titulo)}</h3>
          <p>${escapeHtml(task.descripcion || 'Sin descripcion')}</p>
          <div class="meta-row">
            <span class="badge ${task.estado === 'COMPLETADA' ? 'done' : ''}">${labelEstado(task.estado)}</span>
            <span class="badge ${task.prioridad === 'ALTA' ? 'high' : ''}">${labelPrioridad(task.prioridad)}</span>
            ${category}
            <span class="badge ${late ? 'late' : ''}">${formatDate(task.fecha_limite)}</span>
            ${task.importante ? '<span class="badge high">Importante</span>' : ''}
          </div>
        </div>
        <div class="task-actions">
          ${completionButton(task)}
          <button class="small-button" data-action="editar" type="button">Editar</button>
          <button class="small-button" data-action="desactivar" type="button">Eliminar</button>
        </div>
      </div>
    </article>
  `;
}

function completionButton(task) {
  const completada = task.estado === 'COMPLETADA';
  const nextStatus = completada ? 'PENDIENTE' : 'COMPLETADA';
  const label = completada ? 'Marcar como pendiente' : 'Marcar como completada';
  const className = completada ? 'small-button' : 'complete-button';
  return `<button class="${className}" data-action="completar" data-next-status="${nextStatus}" type="button">${label}</button>`;
}

function labelEstado(value) {
  return {
    PENDIENTE: 'Pendiente',
    COMPLETADA: 'Completada'
  }[value] || value;
}

function labelPrioridad(value) {
  return {
    BAJA: 'Baja',
    MEDIA: 'Media',
    ALTA: 'Alta'
  }[value] || value;
}

function renderTaskList(tasks, emptyText = 'No existen tareas para esta vista.') {
  if (!tasks.length) {
    elements.viewContent.innerHTML = `
      <div class="empty-state">
        <h2>Sin tareas</h2>
        <p>${emptyText}</p>
      </div>
    `;
    return;
  }

  elements.viewContent.innerHTML = `<div class="task-list">${tasks.map(taskCard).join('')}</div>`;
}

async function loadTasks(extra = {}) {
  showLoading();
  const tasks = await request(`/tareas${queryFromFilters(extra)}`);
  renderTaskList(tasks, state.filters.busqueda ? 'No hay resultados con esos filtros.' : emptyTextForView());
}

function tareasUnicas(tareas) {
  const ids = new Set();
  return tareas.filter((tarea) => {
    if (ids.has(tarea.id)) return false;
    ids.add(tarea.id);
    return true;
  });
}

async function loadMyDay() {
  showLoading();
  const miDia = await request('/mi-dia');
  const tareas = tareasUnicas([
    ...miDia.vencidas,
    ...miDia.hoy,
    ...miDia.importantes,
    ...miDia.prioridad_alta
  ]);
  renderTaskList(tareas, 'No tienes tareas para hoy.');
}

function emptyTextForView() {
  const textos = {
    pendientes: 'No tienes tareas pendientes.',
    completadas: 'No tienes tareas completadas.',
    importantes: 'No tienes tareas importantes.',
    todas: 'Crea una tarea para empezar.'
  };
  return textos[state.view] || 'No existen tareas para esta vista.';
}

function taskQueryForView() {
  if (state.view === 'pendientes') return { estado: 'PENDIENTE' };
  if (state.view === 'completadas') return { estado: 'COMPLETADA' };
  if (state.view === 'importantes') return { importante: 'true' };
  return {};
}

async function renderCurrentView() {
  elements.title.textContent = viewTitles[state.view];
  document.querySelectorAll('.nav-item').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === state.view);
  });

  try {
    if (state.view === 'mi-dia') {
      await loadMyDay();
    } else if (state.view === 'categorias') {
      await renderCategoriesView();
    } else if (state.view === 'restaurar') {
      await renderRestoreView();
    } else {
      await loadTasks(taskQueryForView());
    }
  } catch (error) {
    renderError(error.message);
  }
}

function renderError(message) {
  elements.viewContent.innerHTML = `
    <div class="error-state">
      <h2>No se pudo conectar con el servidor</h2>
      <p>${escapeHtml(message)} Revisa que PostgreSQL y la API esten activos.</p>
    </div>
  `;
}

function resetTaskForm() {
  elements.taskForm.reset();
  elements.taskId.value = '';
  elements.taskPriority.value = 'MEDIA';
  elements.taskFormTitle.textContent = 'Nueva tarea';
}

function fillTaskForm(task) {
  elements.taskId.value = task.id;
  elements.taskTitle.value = task.titulo;
  elements.taskDescription.value = task.descripcion || '';
  elements.taskPriority.value = task.prioridad;
  elements.taskDate.value = dateInputValue(task.fecha_limite);
  elements.taskCategory.value = task.categoria_id || '';
  elements.taskImportant.checked = task.importante;
  elements.taskFormTitle.textContent = 'Editar tarea';
  elements.taskTitle.focus();
}

async function saveTask(event) {
  event.preventDefault();
  const id = elements.taskId.value;
  const payload = {
    titulo: elements.taskTitle.value.trim(),
    descripcion: elements.taskDescription.value.trim(),
    prioridad: elements.taskPriority.value,
    fecha_limite: elements.taskDate.value || null,
    categoria_id: elements.taskCategory.value || null,
    importante: elements.taskImportant.checked
  };

  try {
    if (!payload.titulo) throw new Error('El titulo de la tarea es obligatorio.');
    if (id) {
      await request(`/tareas/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      showNotice('Tarea actualizada.');
    } else {
      await request('/tareas', { method: 'POST', body: JSON.stringify(payload) });
      showNotice('Tarea creada.');
    }
    resetTaskForm();
    await refreshAll();
  } catch (error) {
    showNotice(error.message, 'error');
  }
}

async function cambiarEstadoTarea(id, estado, button) {
  button.disabled = true;
  button.textContent = 'Guardando...';
  await request(`/tareas/${id}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ estado })
  });
  showNotice(estado === 'COMPLETADA' ? 'Tarea completada.' : 'Tarea marcada como pendiente.');
  await refreshAll();
}

async function handleTaskAction(event) {
  const actionElement = event.target.closest('[data-action]');
  if (!actionElement) return;

  const card = event.target.closest('[data-task-id]');
  if (!card) return;
  const id = Number(card.dataset.taskId);
  const action = actionElement.dataset.action;
  if (event.type !== 'click') return;

  try {
    if (action === 'completar') {
      await cambiarEstadoTarea(id, actionElement.dataset.nextStatus, actionElement);
    }

    if (action === 'editar') {
      const task = await request(`/tareas/${id}`);
      fillTaskForm(task);
    }

    if (action === 'desactivar') {
      const confirmed = await confirmAction('La tarea pasara a registros inactivos.');
      if (!confirmed) return;
      await request(`/tareas/${id}/desactivar`, { method: 'PATCH' });
      showNotice('Registro desactivado.');
      await refreshAll();
    }
  } catch (error) {
    showNotice(error.message, 'error');
  }
}

async function renderCategoriesView() {
  showLoading();
  await loadCategories();
  elements.viewContent.innerHTML = `
    <section class="view-section">
      <form class="category-tools" id="category-form">
        <div class="form-row">
          <label>
            <span>Nombre</span>
            <input id="category-name" maxlength="80" required>
          </label>
          <label>
            <span>Color</span>
            <input id="category-color" placeholder="#2F6F73">
          </label>
        </div>
        <button class="primary-action" type="submit">${state.categoryEditId ? 'Guardar categoria' : 'Crear categoria'}</button>
      </form>
      <div class="category-list">
        ${state.categories.map((category) => `
          <div class="category-row" data-category-id="${category.id}">
            <div class="meta-row">
              <span class="color-chip" style="background:${escapeHtml(category.color || '#ded8ce')}"></span>
              <strong>${escapeHtml(category.nombre)}</strong>
            </div>
            <div class="meta-row">
              <button class="small-button" data-category-action="edit" type="button">Editar</button>
              <button class="small-button" data-category-action="remove" type="button">Desactivar</button>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

async function handleCategorySubmit(event) {
  if (event.target.id !== 'category-form') return;
  event.preventDefault();
  const name = document.querySelector('#category-name').value.trim();
  const color = document.querySelector('#category-color').value.trim();
  try {
    if (!name) throw new Error('El nombre de la categoria es obligatorio.');
    if (state.categoryEditId) {
      await request(`/categorias/${state.categoryEditId}`, {
        method: 'PUT',
        body: JSON.stringify({ nombre: name, color })
      });
      showNotice('Categoria actualizada.');
    } else {
      await request('/categorias', {
        method: 'POST',
        body: JSON.stringify({ nombre: name, color })
      });
      showNotice('Categoria creada.');
    }
    state.categoryEditId = null;
    await loadCategories();
    await renderCategoriesView();
  } catch (error) {
    showNotice(error.message, 'error');
  }
}

async function handleCategoryAction(event) {
  const actionElement = event.target.closest('[data-category-action]');
  if (!actionElement) return;
  const row = event.target.closest('[data-category-id]');
  const id = Number(row.dataset.categoryId);
  const category = state.categories.find((item) => item.id === id);

  try {
    if (actionElement.dataset.categoryAction === 'edit') {
      state.categoryEditId = id;
      document.querySelector('#category-name').value = category.nombre;
      document.querySelector('#category-color').value = category.color || '';
      document.querySelector('#category-name').focus();
    }

    if (actionElement.dataset.categoryAction === 'remove') {
      const confirmed = await confirmAction('La categoria se ocultara de la lista activa. Las tareas relacionadas se conservan.');
      if (!confirmed) return;
      await request(`/categorias/${id}/desactivar`, { method: 'PATCH' });
      showNotice('Registro desactivado.');
      await loadCategories();
      await renderCategoriesView();
      await refreshAll(false);
    }
  } catch (error) {
    showNotice(error.message, 'error');
  }
}

async function renderRestoreView() {
  showLoading();
  const [tasks, categories] = await Promise.all([
    request('/tareas?activo=false'),
    request('/categorias?activo=false')
  ]);
  elements.viewContent.innerHTML = `
    <section class="view-section">
      <div>
        <h2>Tareas inactivas</h2>
        <div class="restore-list">
          ${tasks.length ? tasks.map((task) => restoreRow('task', task.id, task.titulo)).join('') : '<div class="empty-state"><p>No hay tareas para restaurar.</p></div>'}
        </div>
      </div>
      <div>
        <h2>Categorias inactivas</h2>
        <div class="restore-list">
          ${categories.length ? categories.map((category) => restoreRow('category', category.id, category.nombre)).join('') : '<div class="empty-state"><p>No hay categorias para restaurar.</p></div>'}
        </div>
      </div>
    </section>
  `;
}

function restoreRow(type, id, label) {
  return `
    <div class="category-row" data-restore-type="${type}" data-restore-id="${id}">
      <strong>${escapeHtml(label)}</strong>
      <button class="small-button" data-restore-action type="button">Restaurar</button>
    </div>
  `;
}

async function handleRestore(event) {
  const button = event.target.closest('[data-restore-action]');
  if (!button) return;
  const row = event.target.closest('[data-restore-id]');
  const id = Number(row.dataset.restoreId);
  const type = row.dataset.restoreType;
  const path = type === 'task' ? `/tareas/${id}/restaurar` : `/categorias/${id}/restaurar`;

  try {
    await request(path, { method: 'PATCH' });
    showNotice('Registro restaurado.');
    await loadCategories();
    await refreshAll();
  } catch (error) {
    showNotice(error.message, 'error');
  }
}

function confirmAction(message) {
  elements.confirmMessage.textContent = message;
  elements.confirmModal.hidden = false;

  return new Promise((resolve) => {
    function close(value) {
      elements.confirmModal.hidden = true;
      elements.confirmCancel.removeEventListener('click', cancel);
      elements.confirmAccept.removeEventListener('click', accept);
      resolve(value);
    }
    function cancel() {
      close(false);
    }
    function accept() {
      close(true);
    }
    elements.confirmCancel.addEventListener('click', cancel);
    elements.confirmAccept.addEventListener('click', accept);
  });
}

async function refreshAll(renderView = true) {
  await Promise.all([loadSummary(), loadCategories()]);
  if (renderView) await renderCurrentView();
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((button) => {
    button.addEventListener('click', async () => {
      state.view = button.dataset.view;
      await renderCurrentView();
    });
  });

  elements.searchInput.addEventListener('input', async (event) => {
    state.filters.busqueda = event.target.value.trim();
    if (!['mi-dia', 'categorias', 'restaurar'].includes(state.view)) await renderCurrentView();
  });

  elements.priorityFilter.addEventListener('change', async (event) => {
    state.filters.prioridad = event.target.value;
    if (!['mi-dia', 'categorias', 'restaurar'].includes(state.view)) await renderCurrentView();
  });

  elements.categoryFilter.addEventListener('change', async (event) => {
    state.filters.categoria = event.target.value;
    if (!['mi-dia', 'categorias', 'restaurar'].includes(state.view)) await renderCurrentView();
  });

  elements.orderFilter.addEventListener('change', async (event) => {
    state.filters.orden = event.target.value;
    if (!['mi-dia', 'categorias', 'restaurar'].includes(state.view)) await renderCurrentView();
  });

  elements.overdueFilter.addEventListener('change', async (event) => {
    state.filters.vencidas = event.target.checked;
    if (!['mi-dia', 'categorias', 'restaurar'].includes(state.view)) await renderCurrentView();
  });

  elements.taskForm.addEventListener('submit', saveTask);
  elements.clearFormButton.addEventListener('click', resetTaskForm);
  elements.newTaskButton.addEventListener('click', () => {
    resetTaskForm();
    elements.taskTitle.focus();
  });
  elements.viewContent.addEventListener('click', handleTaskAction);
  elements.viewContent.addEventListener('change', handleTaskAction);
  elements.viewContent.addEventListener('submit', handleCategorySubmit);
  elements.viewContent.addEventListener('click', handleCategoryAction);
  elements.viewContent.addEventListener('click', handleRestore);
}

async function init() {
  bindEvents();
  try {
    await refreshAll();
  } catch (error) {
    renderError(error.message);
    showNotice('Base de datos no disponible o API detenida.', 'error');
  }
}

init();

