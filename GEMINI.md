# Front-End System Constitution (GEMINI.md)
Course: COP2830 - Web Development I (Fall 2026)
Project: Neighborhood Issue Tracker (Zero-Framework Client Architecture)

## Core Architectural Rules
1. **MARKUP**: Use semantic HTML5 elements ONLY (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`). No `<div>` or `<span>` button hacks. Adhere strictly to WCAG 2.1 AA and ARIA standards.
2. **STYLING**: Consume `:root` CSS custom properties defined in `css/style.css`. DO NOT generate inline styles (`style="..."`) in HTML or via JavaScript (`element.style.*`). Use CSS classes or `data-*` attributes for visual state changes.
3. **SCRIPTING**: Use ES6+ strict mode (`'use strict';`) and event delegation on parent containers. NEVER use `eval()`, `new Function()`, `document.write()`, or `innerHTML` / `outerHTML` / `insertAdjacentHTML()`.
4. **SECURITY**: Escape and render all dynamic text inputs exclusively using `textContent` and safe DOM node creation (`document.createElement`, `appendChild`) to prevent DOM-based XSS. Enforce strict Content Security Policy (CSP) headers and validate/sanitize all data persisted in client storage.

## Dependency Governance (RFC Protocol)
- Zero external CSS or JS frameworks (no Bootstrap, Tailwind, React, jQuery).
- Any proposed utility library requires a formal `[DEPENDENCY RFC]` verifying accessible fallback capabilities and bundle weight prior to human approval.
