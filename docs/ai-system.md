# DigiTwin AI System

## Principle

The AI system is not the product.

The AI system is the intelligence layer operating on top of the student's structured state.

---

# Core AI Loop

Student State
    ↓
State Analysis
    ↓
Goal Analysis
    ↓
Skill Gap Analysis
    ↓
Roadmap
    ↓
Study Plan
    ↓
Recommendations
    ↓
Student Activity
    ↓
New Evidence
    ↓
Twin Update

---

# AI Responsibilities

AI may assist with:

- understanding natural-language goals
- decomposing goals
- identifying skills
- explaining skill gaps
- generating roadmap proposals
- generating study plans
- recommending learning resources
- explaining recommendations
- adapting plans
- tutoring
- summarizing progress
- explaining Twin changes
- matching opportunities

---

# Deterministic Responsibilities

The backend remains responsible for:

- authentication
- authorization
- persistence
- data validation
- user permissions
- timestamps
- progress calculations
- task completion
- scheduling constraints
- database relationships
- auditability

AI must not silently mutate critical state.

AI-generated changes should pass through validated application logic.

---

# Digital Twin

The Twin should represent:

### State

What the system currently believes about the student.

### Evidence

Why the system believes it.

### Confidence

How reliable the state estimate is.

### History

How the state has changed.

---

# Explainability

Important AI-generated conclusions should expose their basis.

Example:

Skill: Mathematics

Confidence: Medium

Evidence:

- 3 assessments
- 7 completed learning activities
- recent quiz performance
- student self-assessment

Updated:

Today

---

# Personalization

Recommendations should consider:

- current skills
- target goal
- timeline
- available time
- completed work
- missed work
- learning preferences
- current subjects
- previous performance

Generic recommendations should be avoided when personalized information exists.

---

# AI Safety

AI outputs must be treated as recommendations.

Never allow model output to directly execute privileged operations.

All structured AI outputs must be validated against schemas.

---

# Provider Independence

The AI layer should avoid tightly coupling domain logic to a single model provider.

Use an abstraction allowing models/providers to change without rewriting product logic.
