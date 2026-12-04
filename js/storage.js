'use strict';

const STORAGE_KEY = 'civicpulse_issues_v1';

const ALLOWED_STATUSES = Object.freeze(['Open', 'In Progress', 'Resolved']);
const ALLOWED_PRIORITIES = Object.freeze(['Low', 'Medium', 'High']);
const ALLOWED_CATEGORIES = Object.freeze([
  'Road & Sidewalk',
  'Street Lighting',
  'Water & Drainage',
  'Sanitation & Parks'
]);

export const FALLBACK_ISSUES = Object.freeze([
  {
    id: 'ISS-1001',
    title: 'Deep pothole near crosswalk',
    category: 'Road & Sidewalk',
    priority: 'High',
    location: 'Maple Ave & 12th Street',
    description: 'Large asphalt crater right on the pedestrian crossing lane. Collects rainwater and poses a hazard to cyclists and cars.',
    status: 'Open',
    upvotes: 14,
    createdAt: '2026-11-28T09:15:00Z'
  },
  {
    id: 'ISS-1002',
    title: 'Flickering street lamp outside community library',
    category: 'Street Lighting',
    priority: 'Medium',
    location: '420 Cedar Boulevard',
    description: 'Pole #18 flickers continuously after sunset, leaving the north sidewalk poorly illuminated.',
    status: 'In Progress',
    upvotes: 8,
    createdAt: '2026-11-29T18:40:00Z'
  },
  {
    id: 'ISS-1003',
    title: 'Clogged storm drain causing curb flooding',
    category: 'Water & Drainage',
    priority: 'High',
    location: 'Pine Street & 3rd Ave',
    description: 'Leaves and debris are blocking the storm grate. Heavy rain causes water to pool across the corner ramp.',
    status: 'Open',
    upvotes: 19,
    createdAt: '2026-11-30T14:10:00Z'
  },
  {
    id: 'ISS-1004',
    title: 'Overflowing recycling bin at Oakridge Park',
    category: 'Sanitation & Parks',
    priority: 'Low',
    location: 'Oakridge Park East Entrance',
    description: 'Public recycling container has reached full capacity after the weekend community event.',
    status: 'Resolved',
    upvotes: 5,
    createdAt: '2026-11-25T11:00:00Z'
  }
]);

/**
 * Normalizes and validates an individual issue object from external/stored data.
 * Prevents malformed structures or unexpected values from entering application state.
 */
export function sanitizeIssue(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const id = typeof raw.id === 'string' && /^ISS-[A-Za-z0-9-]+$/.test(raw.id)
    ? raw.id
    : `ISS-${Date.now()}`;

  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 80) : '';
  const location = typeof raw.location === 'string' ? raw.location.trim().slice(0, 100) : '';
  const description = typeof raw.description === 'string' ? raw.description.trim().slice(0, 300) : '';

  if (title.length < 5 || location.length < 4 || description.length < 10) {
    return null;
  }

  const category = ALLOWED_CATEGORIES.includes(raw.category)
    ? raw.category
    : 'Road & Sidewalk';

  const priority = ALLOWED_PRIORITIES.includes(raw.priority)
    ? raw.priority
    : 'Medium';

  const status = ALLOWED_STATUSES.includes(raw.status)
    ? raw.status
    : 'Open';

  const upvotes = Number.isInteger(raw.upvotes) && raw.upvotes >= 0 && raw.upvotes <= 100000
    ? raw.upvotes
    : 0;

  const createdAt = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
    ? raw.createdAt
    : new Date().toISOString();

  return {
    id,
    title,
    category,
    priority,
    location,
    description,
    status,
    upvotes,
    createdAt
  };
}

/**
 * Loads issues from localStorage if valid data exists; otherwise fetches data/issues.json.
 */
export async function loadIssues() {
  try {
    const savedRaw = window.localStorage.getItem(STORAGE_KEY);
    if (savedRaw !== null) {
      const parsed = JSON.parse(savedRaw);
      if (Array.isArray(parsed)) {
        return parsed.map(sanitizeIssue).filter(Boolean);
      }
    }
  } catch (error) {
    console.warn('Unable to read stored issues; falling back to remote/default dataset.', error);
  }

  return fetchInitialIssues();
}

/**
 * Fetches initial issues from data/issues.json with fallback to FALLBACK_ISSUES.
 */
export async function fetchInitialIssues() {
  try {
    const response = await fetch('data/issues.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Invalid JSON payload');
    }
    const sanitized = data.map(sanitizeIssue).filter(Boolean);
    saveIssues(sanitized);
    return sanitized;
  } catch (error) {
    console.warn('Fetch from data/issues.json unavailable; using local fallback dataset.', error);
    const fallbackCopy = FALLBACK_ISSUES.map((item) => ({ ...item }));
    saveIssues(fallbackCopy);
    return fallbackCopy;
  }
}

/**
 * Persists sanitized issue list to localStorage.
 */
export function saveIssues(issues) {
  try {
    const cleanList = Array.isArray(issues)
      ? issues.map(sanitizeIssue).filter(Boolean)
      : [];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanList));
  } catch (error) {
    console.error('Failed to persist issues to localStorage:', error);
  }
}

export function isValidStatus(status) {
  return ALLOWED_STATUSES.includes(status);
}
