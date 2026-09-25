# DigiTwin Architecture & Product Decisions

This file records decisions that should remain stable unless explicitly changed.

---

## ADR-001 — DigiTwin is Twin-Centric

DigiTwin is fundamentally a Digital Twin system for student development.

The Twin connects:

- current state
- goals
- skills
- roadmap
- study plan
- activity
- recommendations
- opportunities

---

## ADR-002 — Mobile First

The primary daily student experience is mobile.

The web application provides deeper analytics and planning.

---

## ADR-003 — Modular Monolith

The backend begins as a modular monolith.

Microservices are not introduced without a demonstrated requirement.

---

## ADR-004 — PostgreSQL as Source of Truth

PostgreSQL is the primary persistent datastore.

---

## ADR-005 — AI Does Not Own Business State

AI may recommend or generate structured proposals.

Application/domain logic validates and persists state changes.

---

## ADR-006 — Design System Before Feature Explosion

The product must establish a coherent design system before building large numbers of feature screens.

---

## ADR-007 — Commit Frequently

Development proceeds through small coherent commits.

Large feature dumps should be avoided.

---

## ADR-008 — Current Phase Has Scope Priority

Future-phase functionality should not be implemented early unless it is required by the current phase.
