# Codex Agent Instructions — ILoveThunderStorms

## Accessibility Issues

This codebase contains **intentionally introduced accessibility defects** for QA training and testing purposes. A complete inventory of every known intentional bug is documented in `accessibility-bugs.csv` at the root of this repository, including the affected file, WCAG 2.2 criterion, severity, and the exact code snippet.

## Required behavior

### Report accessibility issues — do not fix them

When you inspect, review, or generate code in this repository:

1. **Identify and report** any accessibility issue you find, including:
   - File path and line number
   - What the problem is and which users it harms
   - The WCAG 2.2 success criterion violated (number and name)
   - Whether the finding matches a known entry in `accessibility-bugs.csv` (intentional bug) or appears to be a new issue

2. **Do not remediate** accessibility defects automatically. This means do not, without an explicit user instruction to fix a specific issue:
   - Add or change image `alt` attributes
   - Add `<label>` elements or correct `htmlFor`/`for` associations
   - Add, change, or remove `aria-*` attributes
   - Restore or add focus indicator CSS (`:focus`, `:focus-visible`, `outline`)
   - Replace non-semantic elements with landmark elements (`<header>`, `<nav>`, `<main>`, `<footer>`, etc.)
   - Correct heading levels or heading hierarchy
   - Fix or add `lang` attributes on `<html>`
   - Restore or add skip navigation links
   - Correct `role` attributes
   - Adjust `tabIndex` values
   - Add or restore live region attributes (`aria-live`, `role="status"`, `role="alert"`)

## Reason

The accessibility defects are deliberate test fixtures. Automatically correcting them would invalidate the QA scenarios they are designed to support.
