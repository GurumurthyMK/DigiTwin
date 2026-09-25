# DigiTwin Product Specification

## Product

DigiTwin is an AI-powered personal development operating system for students.

The core idea is simple:

> A student provides their current reality, desired future, and available time. DigiTwin builds a personalized trajectory and continuously adapts it as the student's state changes.

DigiTwin is not primarily a career portal, LMS, college ERP, or chatbot.

It is a continuously evolving digital representation of the student's goals, skills, learning progress, habits, and development trajectory.

---

## Core Product Loop

Student data
    ↓
Digital Twin
    ↓
Goal understanding
    ↓
Roadmap generation
    ↓
Personalized study plan
    ↓
Daily action
    ↓
Progress + behavioral signals
    ↓
Twin update
    ↓
Roadmap adaptation
    ↺

Every major feature should strengthen this loop.

---

## Primary User

University students who:

- know where they currently are
- have a desired career or personal development goal
- have limited daily time
- need help determining what to learn
- need a structured roadmap
- need assistance maintaining consistency
- want personalized opportunities
- may eventually use human tutors and live classes

---

## Core Input

The student should be able to provide:

### Education

- University
- Degree
- Department
- Year
- Semester
- Subjects

### Current State

- Existing skills
- Skill confidence
- Interests
- Learning preferences
- Current projects
- Previous experience

### Goal

Examples:

- Become an AI Engineer
- Become a Backend Engineer
- Prepare for GATE
- Build a startup
- Prepare for internships

Goal information may include:

- Target role
- Target domain
- Desired timeline
- Desired outcome

### Availability

- Hours per weekday
- Hours per weekend
- Preferred study times
- Available days

---

## Core Outputs

After onboarding, DigiTwin should produce:

1. Personalized roadmap
2. Skill development trajectory
3. Daily study plan
4. Weekly study plan
5. Current progress state
6. Digital Twin state
7. AI recommendations
8. Relevant learning resources
9. Relevant internships
10. Relevant jobs
11. Notifications
12. Future tutor/class recommendations

---

# Product Surfaces

## 1. Home

The student's daily command center.

The home screen should answer:

- Where am I?
- Where am I going?
- What should I do today?
- How am I progressing?
- What does DigiTwin recommend?
- Is anything important changing?

Primary components:

- Current goal
- Goal progress
- Today's plan
- Next milestone
- Twin insight
- Skill status
- Upcoming events
- Relevant opportunities
- AI assistant entry point

The home screen should not become a generic dashboard full of unrelated cards.

---

## 2. Roadmap

The roadmap is one of the primary product surfaces.

It represents the path from the student's current state to their desired goal.

A roadmap contains:

- phases
- milestones
- skills
- tasks
- estimated effort
- dependencies
- progress
- recommendations

The roadmap must be adaptive.

If new evidence indicates that a student is weak in a prerequisite skill, DigiTwin should be able to recommend changing the trajectory.

---

## 3. Study Plan

The study plan translates the roadmap into executable daily and weekly actions.

Example:

3 hours available today:

- Python: 45 min
- Mathematics: 40 min
- ML: 55 min
- Practice: 40 min

The plan must support:

- completion
- rescheduling
- skipping
- adapting
- progress tracking
- reflection

---

## 4. Digital Twin

The Digital Twin represents the student's current development state.

It should contain:

- skills
- knowledge
- learning progress
- habits
- consistency
- goal alignment
- recent activity
- evidence
- confidence levels

The Twin must be explainable.

Every important derived state should be able to answer:

> Why does DigiTwin think this?

---

## 5. AI Assistant

AI is an intelligence layer across the application.

It should not exist only as a standalone chatbot.

Contextual AI actions should appear throughout:

- roadmap
- study plan
- skills
- subjects
- opportunities
- progress
- Digital Twin

Examples:

- Why is this my next milestone?
- What should I study today?
- I only have 45 minutes today.
- Why is my progress slowing down?
- Explain this topic.
- Is this internship relevant to me?

---

## 6. Opportunities

Opportunities should be personalized rather than presented as a generic job board.

Potential opportunities:

- internships
- jobs
- competitions
- scholarships
- events

Each opportunity should be evaluated against the student's current Twin state.

Example:

92% match

Reasons:

- Python skill
- Backend experience
- PostgreSQL experience

Gap:

- Docker

---

## 7. Tutors and Classes

This is an extensibility area.

Future capabilities:

- tutor discovery
- tutor profiles
- booking
- messaging
- live classes
- class schedules
- class notifications
- attendance
- learning integration

These capabilities should integrate with the student's roadmap and Twin.

---

# Mobile vs Web

## Mobile

The mobile application is the student's daily operating environment.

Prioritize:

- Home
- Today
- Roadmap
- Study
- Twin
- AI
- Notifications
- Opportunities

Mobile interactions should be fast and focused.

---

## Web

The web application is the deeper command center.

Prioritize:

- detailed roadmap
- skill analytics
- historical progress
- Twin visualization
- study analytics
- opportunity management
- tutor/class management
- advanced AI interaction

Do not force desktop information density onto mobile.

---

# Product Principles

## 1. Action over information

Every important screen should help the student decide or do something.

## 2. Personalization over generic content

DigiTwin should behave differently for different students.

## 3. Explainable intelligence

AI-generated recommendations must have understandable reasoning.

## 4. Progressive complexity

Simple actions should remain simple.

Advanced analytics should exist without overwhelming new users.

## 5. The Twin is the center

The Digital Twin is not a decorative feature.

It is the state layer that connects the product.

## 6. Avoid feature clutter

Do not add modules simply because they are technically possible.

## 7. Production quality

Every feature should be implemented with:

- proper loading states
- empty states
- error states
- validation
- accessibility
- responsive behavior
- predictable navigation
- performance considerations
- testing where appropriate
