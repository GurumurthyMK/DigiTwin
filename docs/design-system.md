# DigiTwin Design System

## Design Direction

DigiTwin should feel like:

- premium AI software
- sophisticated productivity software
- personal intelligence system
- modern developer/productivity tooling

It must NOT feel like:

- college ERP
- generic SaaS dashboard
- template marketplace UI
- generic AI chatbot
- overly colorful student application

---

# Visual Language

Primary direction:

- dark-first
- restrained
- atmospheric
- high contrast
- subtle glass surfaces
- intelligent data visualization
- soft gradients
- controlled glow
- precise typography
- generous spacing

Glass effects must support hierarchy rather than cover the entire interface.

Avoid excessive:

- blur
- glow
- gradients
- floating cards
- shadows
- animation

---

# Color System

Base:

- Background: #0B0D12
- Surface: #11141B
- Elevated Surface: #171B24

Primary:

- Electric Indigo: #6D5DFB

Secondary:

- Cyan: #42D9FF

Success:

- #35D07F

Warning:

- #FFB84D

Danger:

- #FF5C6C

Text:

- Primary: near-white
- Secondary: muted cool gray
- Tertiary: low-contrast gray

Colors should be tokenized.

Never hard-code colors inside individual components.

---

# Typography

Preferred font direction:

- Geist
- Inter

Use a strict type scale.

Large typography should primarily communicate:

- goals
- metrics
- milestones
- important states

Avoid excessive oversized marketing typography inside the application.

---

# Iconography

Primary icon library:

Lucide.

Do not mix unrelated icon systems.

Custom icons may be introduced for unique DigiTwin concepts.

Icons should have consistent:

- stroke width
- size
- alignment
- visual weight

---

# Radius

Use a consistent radius scale.

Avoid every component having a different radius.

---

# Motion

Animation should communicate:

- hierarchy
- state change
- continuity
- cause and effect

Animation must not exist merely for decoration.

Preferred motion characteristics:

- short
- smooth
- spring-based where appropriate
- subtle
- interruptible
- responsive to interaction

Important animation patterns:

- page transitions
- shared element transitions
- card expansion
- progress animation
- roadmap node transitions
- graph movement
- modal/sheet transitions
- button press feedback
- loading states
- staggered content entrance

Avoid excessive bouncing.

---

# Mobile Interaction

Use native-feeling gestures.

Examples:

- swipe
- drag
- bottom sheets
- pull interaction
- long press where appropriate
- horizontal carousels
- drag-to-reschedule

Interactions should feel intentional.

---

# Components

Core component system:

- Button
- IconButton
- Card
- GlassCard
- Badge
- Avatar
- Progress
- ProgressRing
- Metric
- Stat
- Timeline
- RoadmapNode
- Roadmap
- SkillGraph
- Task
- TaskGroup
- Calendar
- BottomSheet
- Modal
- Drawer
- Tabs
- SegmentedControl
- Carousel
- Tooltip
- Toast
- Skeleton
- EmptyState
- ErrorState
- AIMessage
- AIInsight
- OpportunityCard
- TutorCard
- Notification

---

# Accessibility

All interactive elements must:

- have accessible labels
- have visible focus states where applicable
- support sufficient contrast
- support dynamic text where possible
- respect reduced-motion preferences

Animations must not make essential information inaccessible.

---

# Responsive Design

The web application must support:

- laptop
- desktop
- large desktop
- tablet

Mobile must have its own intentional UX.

Do not simply shrink desktop layouts onto mobile.

---

# Design Quality Rule

Before adding a new component, check whether an existing component can be extended.

The product should feel like one coherent system rather than hundreds of individually designed screens.
