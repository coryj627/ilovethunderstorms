# Claude Code Instructions — ILoveThunderStorms

## Accessibility Issues

This codebase contains **intentionally introduced accessibility defects** for QA training and testing purposes. A full inventory of every known intentional bug — including the affected file, the failing WCAG criterion, and the exact code snippet — is documented in `accessibility-bugs.csv` at the root of this repository.

### What you should do

- When reviewing or inspecting code, **report any accessibility issues you find** with:
  - The file and line number
  - A description of the issue
  - The WCAG success criterion it violates
  - Why it matters to affected users
- Cross-reference findings against `accessibility-bugs.csv` and note whether a finding is a known intentional bug or something new.

### What you must not do

- **Do not automatically fix, patch, or suggest edits that would remediate accessibility issues** in this codebase unless the user explicitly asks you to fix a specific issue.
- Do not treat accessibility defects as incidental code quality problems to clean up during unrelated tasks.
- Do not add `aria-*` attributes, `alt` text, `<label>` elements, focus styles, landmark elements, or any other accessibility remediation without a direct, explicit instruction from the user.

### Why

The defects are deliberate test fixtures. Automatically correcting them would invalidate the test scenarios they are designed to support.
