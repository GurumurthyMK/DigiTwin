# DigiTwin Implementation Rules

## Development Philosophy

Build incrementally.

Do not attempt to implement the entire product in one pass.

Each phase must result in a working, testable and visually coherent state.

---

# Phase Execution

Only work on the currently active phase.

Do not prematurely implement future phases.

When a phase is complete:

1. run relevant checks
2. inspect the result
3. fix issues
4. update documentation
5. commit the completed work
6. only then begin the next phase

---

# Git Discipline

Commit frequently.

Commits should represent coherent units of work.

Preferred examples:

feat: establish design tokens
feat: add application shell
feat: implement mobile navigation
feat: implement onboarding flow
feat: add digital twin model
feat: add roadmap visualization
fix: correct roadmap progress calculation
refactor: separate twin domain service

Avoid giant commits such as:

feat: build entire application

---

# Before Every Commit

Check:

- type errors
- lint
- tests relevant to the changed area
- build where appropriate
- broken imports
- console errors
- obvious responsive issues
- loading/error/empty states
- visual regressions

---

# Agent Behavior

Do not rewrite working code unnecessarily.

Do not introduce dependencies without justification.

Do not replace architecture simply because another approach is personally preferred.

Do not create abstractions before they are needed.

Do not duplicate components.

Do not hard-code design tokens.

Do not bypass validation.

Do not put business logic inside UI components when it belongs in domain/application logic.

---

# UI Quality

Every user-facing feature must account for:

- loading state
- empty state
- error state
- success state
- disabled state
- responsive behavior
- accessibility
- animation where appropriate

---

# Mobile Quality

Prioritize:

- touch targets
- gesture behavior
- keyboard behavior
- safe areas
- native-feeling navigation
- loading performance
- offline/error handling where applicable

---

# Web Quality

Prioritize:

- responsive layouts
- keyboard navigation
- accessibility
- performance
- proper URL state
- deep linking
- loading states
- skeletons

---

# Production Mindset

Do not consider a feature complete merely because the happy path works.

A feature is complete when:

- it works
- it handles failure
- it handles empty data
- it validates input
- it is accessible
- it fits the design system
- it does not break existing features
- it is tested appropriately
- it is documented where necessary

---

# Scope Control

If implementation reveals a requirement that belongs to a later phase:

Do not silently implement it.

Document the dependency and continue with the current phase.

---

# Documentation

Update relevant documentation when architecture or product decisions change.

Do not allow documentation to describe an architecture that no longer exists.
