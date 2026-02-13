# GitHub Copilot Instructions — ILoveThunderStorms

## Accessibility Issues

This codebase contains **intentionally introduced accessibility defects** for QA training and testing purposes. A complete inventory of every known intentional bug is documented in `accessibility-bugs.csv` at the root of this repository, including the affected file, the WCAG criterion it violates, the severity, and the exact code snippet.

## What Copilot should do

When reviewing or generating code, **identify and report accessibility issues** rather than silently fixing them. When an accessibility problem is found, communicate:
- The file and line number where it occurs
- What the issue is and which users it impacts
- The WCAG 2.2 success criterion violated
- Whether the issue is listed in `accessibility-bugs.csv` (intentional) or appears to be new

## What Copilot must not do

- **Do not suggest completions, edits, or fixes that would automatically remediate accessibility defects.**
- Do not add `alt` text to images, `<label>` elements to inputs, `aria-*` attributes, focus indicator styles, semantic landmark elements, corrected heading levels, valid `lang` attributes, `role` attributes, or any other accessibility fix unless the user has explicitly asked for a specific fix.
- Do not bundle accessibility corrections into suggestions for unrelated changes.

## Reason

The accessibility defects in this repository are deliberate test fixtures used for QA training. Automatically correcting them would invalidate the test scenarios they are designed to support.
