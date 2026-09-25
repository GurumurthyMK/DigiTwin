# DigiTwin Architecture

## High-Level Architecture

DigiTwin consists of:

1. Mobile application
2. Web application
3. Backend API
4. AI platform
5. PostgreSQL database
6. Cache/background processing
7. Object storage
8. Observability infrastructure

---

# Applications

## Mobile

Technology:

- Expo
- React Native
- Expo Router
- TypeScript
- Reanimated
- Gesture Handler
- NativeWind or equivalent token-based styling

Purpose:

Daily student interaction.

---

## Web

Technology:

- Next.js
- TypeScript
- Tailwind
- shadcn/ui
- Radix
- Motion

Purpose:

Advanced planning, analytics and administration of the student's personal development system.

---

# Backend

Technology:

- Python
- FastAPI
- Pydantic
- SQLAlchemy
- PostgreSQL

Architecture:

Modular monolith initially.

Do not introduce microservices without a concrete requirement.

---

# Backend Domains

Core domains:

- identity
- profile
- education
- goals
- skills
- twin
- roadmap
- study
- learning
- opportunities
- tutors
- classes
- notifications
- AI

Each domain should have clear boundaries.

---

# Data Flow

Student input
    ↓
Profile / Education / Goal / Availability
    ↓
Twin State
    ↓
AI + Domain Logic
    ↓
Roadmap
    ↓
Study Plan
    ↓
Student Activity
    ↓
Evidence
    ↓
Twin Update

---

# AI Architecture

AI should be implemented as an intelligence layer over domain data.

Do not place business logic exclusively inside prompts.

The backend must own:

- validation
- state
- rules
- permissions
- persistence
- deterministic calculations

AI should assist with:

- interpretation
- decomposition
- recommendation
- explanation
- personalization
- generation

---

# Database

PostgreSQL is the source of truth.

Core entities include:

- User
- Profile
- Education
- Goal
- GoalMilestone
- Skill
- SkillEvidence
- Twin
- TwinSnapshot
- TwinSignal
- Roadmap
- RoadmapPhase
- RoadmapMilestone
- RoadmapTask
- StudyPlan
- StudySession
- StudyActivity
- LearningResource
- AIConversation
- AIMessage
- AIInsight
- Opportunity
- Tutor
- Class
- Notification

Deferred until the capability needs them (no speculative tables):
`GoalMilestone` (goal decomposition lives in roadmap phases),
`SkillEvidence` (covered by `TwinSignal`), `LearningResource` (curated
in-code catalog until an ingestion pipeline exists), `AIConversation` /
`AIMessage` / `AIInsight` (no model provider wired yet; assist outputs
are derived, not persisted).

Update (Phase 8): `GoalMilestone`, `LearningResource`,
`AIConversation`, `AIMessage` and `AIInsight` graduated from this list
— milestones mirror roadmap phases, resources seed from the curated
catalog into an ingestion-ready table, and conversations/insights
persist grounded assist outputs. `SkillEvidence` remains covered by
`TwinSignal` by design.

---

# State Management

Server state:

TanStack Query.

Local UI/application state:

Zustand where required.

Do not duplicate server state into global client state without justification.

---

# Caching

Redis may be used for:

- caching
- temporary state
- background job coordination
- rate control where required
- expensive computation results

Do not use Redis as the primary database.

---

# Background Processing

Background workers should handle operations such as:

- roadmap generation
- Twin recalculation
- notifications
- opportunity processing
- scheduled recommendations
- AI processing that does not need synchronous responses

---

# Storage

Object storage should handle:

- profile images
- learning files
- documents
- generated assets

---

# Observability

Production systems should include:

- structured logs
- error tracking
- metrics
- tracing
- request correlation
- AI operation monitoring

---

# Architecture Principle

Prefer the simplest architecture that satisfies the actual product.

Do not add infrastructure because it sounds sophisticated.
