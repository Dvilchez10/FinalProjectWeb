'use strict';

import {
  loadIssues,
  fetchInitialIssues,
  saveIssues,
  sanitizeIssue,
  isValidStatus
} from './storage.js';

const state = {
  issues: [],
  activeFilter: 'All',
  searchQuery: '',
  role: 'citizen' // 'citizen' | 'company'
};

const dom = {
  form: document.getElementById('issue-form'),
  roleSelect: document.getElementById('role-select'),
  titleInput: document.getElementById('issue-title'),
  categorySelect: document.getElementById('issue-category'),
  prioritySelect: document.getElementById('issue-priority'),
  locationInput: document.getElementById('issue-location'),
  descriptionInput: document.getElementById('issue-description'),
  resetDemoBtn: document.getElementById('reset-demo-btn'),
  searchInput: document.getElementById('search-input'),
  filtersContainer: document.getElementById('status-filters'),
  issuesList: document.getElementById('issues-list'),
  liveStatus: document.getElementById('live-status'),
  statTotal: document.getElementById('stat-total'),
  statOpen: document.getElementById('stat-open'),
  statProgress: document.getElementById('stat-progress'),
  statResolved: document.getElementById('stat-resolved'),
  errors: {
    title: document.getElementById('title-error'),
    category: document.getElementById('category-error'),
    location: document.getElementById('location-error'),
    description: document.getElementById('description-error')
  }
};

function isCompanyUser() {
  return state.role === 'company';
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (typeof text === 'string') {
    el.textContent = text;
  }
  return el;
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Open':
      return 'badge badge--open';
    case 'In Progress':
      return 'badge badge--in-progress';
    case 'Resolved':
      return 'badge badge--resolved';
    default:
      return 'badge';
  }
}

function getPriorityBadgeClass(priority) {
  switch (priority) {
    case 'High':
      return 'badge badge--priority-high';
    case 'Low':
      return 'badge badge--priority-low';
    default:
      return 'badge badge--priority-medium';
  }
}

function setFieldError(inputEl, errorEl, message) {
  if (!inputEl || !errorEl) return;
  if (message) {
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.hidden = false;
  } else {
    inputEl.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
}

function validateForm() {
  let isValid = true;

  const titleVal = dom.titleInput.value.trim();
  const categoryVal = dom.categorySelect.value.trim();
  const locationVal = dom.locationInput.value.trim();
  const descriptionVal = dom.descriptionInput.value.trim();

  if (titleVal.length < 5) {
    setFieldError(dom.titleInput, dom.errors.title, 'Title must be at least 5 characters long.');
    isValid = false;
  } else {
    setFieldError(dom.titleInput, dom.errors.title, '');
  }

  if (!categoryVal) {
    setFieldError(dom.categorySelect, dom.errors.category, 'Please select a category.');
    isValid = false;
  } else {
    setFieldError(dom.categorySelect, dom.errors.category, '');
  }

  if (locationVal.length < 4) {
    setFieldError(dom.locationInput, dom.errors.location, 'Location must be at least 4 characters long.');
    isValid = false;
  } else {
    setFieldError(dom.locationInput, dom.errors.location, '');
  }

  if (descriptionVal.length < 10) {
    setFieldError(dom.descriptionInput, dom.errors.description, 'Description must be at least 10 characters long.');
    isValid = false;
  } else {
    setFieldError(dom.descriptionInput, dom.errors.description, '');
  }

  return isValid;
}

function getFilteredIssues() {
  const query = state.searchQuery.trim().toLowerCase();

  return state.issues.filter((issue) => {
    const matchesStatus = state.activeFilter === 'All' || issue.status === state.activeFilter;
    if (!matchesStatus) return false;

    if (!query) return true;

    const haystack = `${issue.id} ${issue.title} ${issue.category} ${issue.location} ${issue.description}`.toLowerCase();
    return haystack.includes(query);
  });
}

function renderStats() {
  const total = state.issues.length;
  const openCount = state.issues.filter((i) => i.status === 'Open').length;
  const progressCount = state.issues.filter((i) => i.status === 'In Progress').length;
  const resolvedCount = state.issues.filter((i) => i.status === 'Resolved').length;

  dom.statTotal.textContent = String(total);
  dom.statOpen.textContent = String(openCount);
  dom.statProgress.textContent = String(progressCount);
  dom.statResolved.textContent = String(resolvedCount);
}

function buildIssueCard(issue) {
  const article = createEl('article', 'issue-card');
  article.setAttribute('data-issue-id', issue.id);

  // Header
  const header = createEl('div', 'issue-card-header');
  const metaTop = createEl('div', 'issue-meta-top');

  const statusBadge = createEl('span', getStatusBadgeClass(issue.status), issue.status);
  const priorityBadge = createEl('span', getPriorityBadgeClass(issue.priority), `${issue.priority} Priority`);
  const categorySpan = createEl('span', 'badge badge--priority-medium', issue.category);

  metaTop.append(statusBadge, priorityBadge, categorySpan);

  const idSpan = createEl('span', 'issue-id', issue.id);
  header.append(metaTop, idSpan);

  // Body
  const body = createEl('div');
  const titleHeading = createEl('h3', 'issue-title', issue.title);
  const locationP = createEl('p', 'issue-location', `Location: ${issue.location}`);
  const descP = createEl('p', 'issue-description', issue.description);
  body.append(titleHeading, locationP, descP);

  // Footer & Actions
  const footer = createEl('div', 'issue-card-footer');

  const upvoteBtn = createEl('button', 'btn btn-secondary btn-sm', `Support (${issue.upvotes})`);
  upvoteBtn.type = 'button';
  upvoteBtn.dataset.action = 'upvote';
  upvoteBtn.dataset.id = issue.id;
  upvoteBtn.setAttribute('aria-label', `Support issue ${issue.title}, current supports ${issue.upvotes}`);

  const actionsDiv = createEl('div', 'issue-actions');

  // Only Company (Staff) can update status to In Progress or Resolved
  if (isCompanyUser()) {
    if (issue.status !== 'In Progress') {
      const progressBtn = createEl('button', 'btn btn-secondary btn-sm', 'Mark In Progress');
      progressBtn.type = 'button';
      progressBtn.dataset.action = 'set-status';
      progressBtn.dataset.status = 'In Progress';
      progressBtn.dataset.id = issue.id;
      actionsDiv.appendChild(progressBtn);
    }

    if (issue.status !== 'Resolved') {
      const resolveBtn = createEl('button', 'btn btn-primary btn-sm', 'Mark Resolved');
      resolveBtn.type = 'button';
      resolveBtn.dataset.action = 'set-status';
      resolveBtn.dataset.status = 'Resolved';
      resolveBtn.dataset.id = issue.id;
      actionsDiv.appendChild(resolveBtn);
    }

    const deleteBtn = createEl('button', 'btn btn-danger-outline btn-sm', 'Delete');
    deleteBtn.type = 'button';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.dataset.id = issue.id;
    deleteBtn.setAttribute('aria-label', `Delete issue ${issue.title}`);
    actionsDiv.appendChild(deleteBtn);
  }

  footer.append(upvoteBtn);
  if (actionsDiv.childNodes.length > 0) {
    footer.appendChild(actionsDiv);
  }

  article.append(header, body, footer);
  return article;
}

function renderIssues(announcementText = '') {
  renderStats();

  const filtered = getFilteredIssues();
  dom.issuesList.replaceChildren();

  if (filtered.length === 0) {
    const emptyBox = createEl(
      'div',
      'empty-state',
      'No neighborhood issues match the current filter or search query.'
    );
    dom.issuesList.appendChild(emptyBox);
  } else {
    const fragment = document.createDocumentFragment();
    filtered.forEach((issue) => {
      fragment.appendChild(buildIssueCard(issue));
    });
    dom.issuesList.appendChild(fragment);
  }

  if (announcementText) {
    dom.liveStatus.textContent = announcementText;
  } else {
    dom.liveStatus.textContent = `Showing ${filtered.length} of ${state.issues.length} community issues.`;
  }
}

function handleRoleChange(event) {
  const nextRole = event.target.value === 'company' ? 'company' : 'citizen';
  state.role = nextRole;
  const label = nextRole === 'company' ? 'Company (Staff)' : 'Citizen';
  renderIssues(`Switched active view to ${label}.`);
}

function handleFormSubmit(event) {
  event.preventDefault();
  if (!validateForm()) {
    const firstInvalid = dom.form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) {
      firstInvalid.focus();
    }
    return;
  }

  const candidate = sanitizeIssue({
    id: `ISS-${Math.floor(1000 + Math.random() * 9000)}`,
    title: dom.titleInput.value,
    category: dom.categorySelect.value,
    priority: dom.prioritySelect.value,
    location: dom.locationInput.value,
    description: dom.descriptionInput.value,
    status: 'Open',
    upvotes: 1,
    createdAt: new Date().toISOString()
  });

  if (!candidate) return;

  state.issues = [candidate, ...state.issues];
  saveIssues(state.issues);
  dom.form.reset();
  renderIssues(`New issue "${candidate.title}" published.`);
}

function handleFilterClick(event) {
  const btn = event.target.closest('button[data-filter]');
  if (!btn) return;

  const selectedFilter = btn.dataset.filter;
  state.activeFilter = selectedFilter;

  const allButtons = dom.filtersContainer.querySelectorAll('button[data-filter]');
  allButtons.forEach((b) => {
    const isSelected = b.dataset.filter === selectedFilter;
    b.classList.toggle('active', isSelected);
    b.setAttribute('aria-pressed', String(isSelected));
  });

  renderIssues(`Filtered issues by status: ${selectedFilter}.`);
}

function handleSearchInput(event) {
  state.searchQuery = event.target.value;
  renderIssues();
}

function handleIssueListClick(event) {
  const actionBtn = event.target.closest('button[data-action]');
  if (!actionBtn) return;

  const issueId = actionBtn.dataset.id;
  const action = actionBtn.dataset.action;
  if (!issueId || !action) return;

  const targetIndex = state.issues.findIndex((item) => item.id === issueId);
  if (targetIndex === -1) return;

  if (action === 'upvote') {
    const current = state.issues[targetIndex];
    const updated = { ...current, upvotes: current.upvotes + 1 };
    state.issues[targetIndex] = updated;
    saveIssues(state.issues);
    renderIssues(`Added support to ${updated.id}. Total supports: ${updated.upvotes}.`);
    return;
  }

  if (action === 'set-status') {
    if (!isCompanyUser()) {
      renderIssues('Only Company (Staff) accounts can update issue status.');
      return;
    }
    const nextStatus = actionBtn.dataset.status;
    if (!isValidStatus(nextStatus)) return;
    const current = state.issues[targetIndex];
    const updated = { ...current, status: nextStatus };
    state.issues[targetIndex] = updated;
    saveIssues(state.issues);
    renderIssues(`Issue ${updated.id} marked as ${nextStatus}.`);
    return;
  }

  if (action === 'delete') {
    if (!isCompanyUser()) {
      renderIssues('Only Company (Staff) accounts can delete issues.');
      return;
    }
    const removed = state.issues[targetIndex];
    state.issues = state.issues.filter((item) => item.id !== issueId);
    saveIssues(state.issues);
    renderIssues(`Removed issue ${removed.id}: ${removed.title}.`);
  }
}

async function handleResetDemo() {
  const freshIssues = await fetchInitialIssues();
  state.issues = freshIssues;
  state.activeFilter = 'All';
  state.searchQuery = '';
  dom.searchInput.value = '';

  const allButtons = dom.filtersContainer.querySelectorAll('button[data-filter]');
  allButtons.forEach((b) => {
    const isAll = b.dataset.filter === 'All';
    b.classList.toggle('active', isAll);
    b.setAttribute('aria-pressed', String(isAll));
  });

  renderIssues('Sample community dataset restored.');
}

function bindEvents() {
  dom.roleSelect.addEventListener('change', handleRoleChange);
  dom.form.addEventListener('submit', handleFormSubmit);
  dom.filtersContainer.addEventListener('click', handleFilterClick);
  dom.searchInput.addEventListener('input', handleSearchInput);
  dom.issuesList.addEventListener('click', handleIssueListClick);
  dom.resetDemoBtn.addEventListener('click', handleResetDemo);
}

async function init() {
  bindEvents();
  state.issues = await loadIssues();
  renderIssues('Community issue tracker loaded.');
}

init();
