# SightNote – Design Rules
## Visual Direction: iOS 26 Liquid Glass Inspired

## 1. Design Philosophy

### 1.1 Core Design Direction

SightNote adopts a modern visual language inspired by Apple's iOS 26 Liquid Glass design.

The interface should feel:
- Fluid and lightweight.
- Translucent with subtle depth.
- Modern and refined.
- Responsive to user interaction.
- Calm and focused on learning.

The goal is to create an app that feels like a native, premium iOS experience while remaining a responsive web application and PWA.

### 1.2 Core Principles

- **Content First:** Musical notation and practice interactions must remain the primary focus.
- **Glass as an Interface Material:** Use glass effects for navigation, floating controls, toolbars, and selected interactive surfaces.
- **Layered Depth:** Establish visual hierarchy through translucency, blur, subtle highlights, and layered surfaces rather than heavy borders and shadows.
- **Fluid Interaction:** Use subtle transitions and responsive visual feedback.
- **Clarity and Legibility:** Never sacrifice text readability or notation clarity for visual effects.
- **Selective Transparency:** Not every component should look like glass. Use opaque or semi-opaque surfaces where content needs a stable background.

### 1.3 What to Avoid

- Applying glass effects to every card and container.
- Excessive blur that reduces text readability.
- Strong neon colors or exaggerated gradients.
- Heavy drop shadows.
- Thick borders around glass surfaces.
- Excessive floating elements.
- Unnecessary animations.
- A generic dashboard appearance.

---

## 2. Liquid Glass Visual Language

### 2.1 Glass Materials

Define reusable glass materials instead of implementing arbitrary blur effects in individual components.

Use three levels:

**Glass Primary**
- Main navigation.
- Floating action controls.
- Important toolbars.
- High-priority interactive surfaces.

Characteristics:
- Noticeable background blur.
- Semi-transparent surface.
- Subtle light border.
- Soft inner highlight.
- Gentle depth shadow.

**Glass Secondary**
- Small floating controls.
- Filter selectors.
- Segmented controls.
- Contextual tool panels.

Characteristics:
- Moderate transparency.
- Moderate background blur.
- Minimal border.
- Subtle highlight.

**Glass Subtle**
- Secondary overlays.
- Small informational surfaces.
- Non-critical floating labels.

Characteristics:
- Low-opacity background.
- Light blur.
- Minimal visual separation.

Do not use glass materials for every content container.

### 2.2 Glass Surface Properties

Use these as initial CSS design ranges, then refine visually:

| Property | Suggested Range |
|---|---|
| Background opacity | 55–80% |
| Backdrop blur | 16–28 px |
| Border opacity | 15–30% |
| Border radius | 16–28 px |
| Shadow blur | 16–32 px |
| Shadow opacity | 8–16% |

These are starting points, not rigid values. Tune them for both themes and different screen sizes.

### 2.3 Lighting and Highlights

- Use subtle white or theme-aware highlights along the top or edges of glass surfaces.
- Use soft gradients to simulate light interacting with translucent materials.
- Keep reflections understated.
- Avoid strong glossy effects that resemble old skeuomorphic interfaces.
- Ensure highlights remain visible but not distracting in dark mode.

---

## 3. Color System

### 3.1 Theme Support

Support:
- Light Mode.
- Dark Mode.
- System Mode.

System Mode should be the default.

Theme changes should update all surfaces, text, borders, highlights, and shadows consistently.

### 3.2 Light Theme

| Token | Suggested Color | Usage |
|---|---|---|
| Background | `#F2F4F8` | Main background |
| Background Accent | `#E8ECF5` | Subtle background gradients |
| Surface | `#FFFFFF` | Solid content surfaces |
| Glass Surface | `rgba(255,255,255,0.62)` | Primary glass |
| Glass Secondary | `rgba(255,255,255,0.45)` | Secondary glass |
| Text Primary | `#172033` | Main text |
| Text Secondary | `#64748B` | Supporting text |
| Border | `rgba(255,255,255,0.65)` | Glass edge highlight |
| Primary | `#15803D` | Main actions |
| Success | `#16A34A` | Correct answers |
| Error | `#DC2626` | Incorrect answers |

### 3.3 Dark Theme

| Token | Suggested Color | Usage |
|---|---|---|
| Background | `#10131D` | Main background |
| Background Accent | `#1B2030` | Subtle background gradients |
| Surface | `#202638` | Solid content surfaces |
| Glass Surface | `rgba(40,46,65,0.68)` | Primary glass |
| Glass Secondary | `rgba(40,46,65,0.48)` | Secondary glass |
| Text Primary | `#F8FAFC` | Main text |
| Text Secondary | `#A0AEC0` | Supporting text |
| Border | `rgba(255,255,255,0.12)` | Glass edge highlight |
| Primary | `#34D399` | Main actions |
| Success | `#4ADE80` | Correct answers |
| Error | `#F87171` | Incorrect answers |

### 3.4 Background Treatment

- Use a very subtle gradient or soft color variation behind the interface.
- Backgrounds may include a few large, low-opacity blurred color fields.
- Keep background decoration static or nearly static.
- Do not place bright decorative elements directly behind the musical staff.
- The notation area should use a visually stable background for maximum contrast.

### 3.5 Color Usage

- Use accent colors sparingly.
- Use the primary accent for active controls and important actions.
- Use success and error colors consistently.
- Never rely on color alone to communicate correctness.
- Ensure all text meets WCAG AA contrast requirements where applicable.

---

## 4. Typography

### 4.1 Font Selection

Use a modern sans-serif font.

Preferred:
- Inter.
- system-ui.
- SF Pro when available.

Use a dedicated music notation font or notation rendering library for musical symbols.

### 4.2 Typography Scale

| Element | Size | Weight |
|---|---:|---|
| Page title | 26–30 px | 700 |
| Section title | 20–22 px | 600 |
| Card title | 16–18 px | 600 |
| Body | 14–16 px | 400 |
| Secondary | 12–14 px | 400 |
| Button | 14–16 px | 600 |
| Answer label | 28–36 px | 700 |
| Statistics | 24–32 px | 700 |

### 4.3 Typography Rules

- Maintain a clear hierarchy.
- Use tabular numerals for timers and statistics.
- Avoid excessive font weights.
- Keep labels concise.
- Do not use translucent text.
- Text must remain fully readable regardless of the background behind a glass surface.

---

## 5. Layout and Spacing

### 5.1 Layout Principles

- Use a 4 px spacing system.
- Prefer generous whitespace.
- Keep the main practice content centered.
- Avoid excessive nested containers.
- Use glass surfaces to establish interface layers, not to wrap every content group.

Suggested spacing scale:

| Token | Size |
|---|---:|
| XS | 4 px |
| SM | 8 px |
| MD | 12 px |
| LG | 16 px |
| XL | 24 px |
| 2XL | 32 px |
| 3XL | 48 px |

### 5.2 Content Width

- Desktop maximum width: 960–1100 px.
- Mobile horizontal padding: 16–20 px.
- Keep text blocks reasonably narrow.
- Provide sufficient room for notes and ledger lines.

### 5.3 Corner Radius

| Component | Radius |
|---|---:|
| Small controls | 10–14 px |
| Buttons | 14–18 px |
| Cards | 18–22 px |
| Glass panels | 20–28 px |
| Modal/dialog | 24–30 px |
| Floating navigation | Pill or 24–32 px |

Use consistent radii throughout the application.

---

## 6. Navigation

### 6.1 Navigation Style

Navigation should be one of the most recognizable Liquid Glass elements.

Mobile:
- Use a floating bottom navigation bar.
- Apply Glass Primary material.
- Use rounded pill-like geometry.
- Clearly indicate the active destination.
- Respect iOS safe-area insets.
- Keep it visually separated from the main content.

Desktop:
- Use a floating top navigation or compact glass navigation panel.
- Avoid a large permanent sidebar unless future functionality requires it.

### 6.2 Navigation Items

Main sections:

1. Practice.
2. Progress.
3. Settings.

Each item should contain:
- A recognizable icon.
- A short label.
- A clear active state.

The active item may use a subtle tinted glass highlight.

### 6.3 Navigation Interaction

- Use smooth but short transitions.
- Active states should respond immediately.
- Avoid large sliding animations.
- Preserve navigation consistency across all screens.

---

## 7. Practice Screen

The practice screen is the core of SightNote. It should combine Liquid Glass controls with a clean, stable notation area.

### 7.1 Visual Hierarchy

Recommended structure:

1. Floating session toolbar.
2. Question progress.
3. Musical notation area.
4. Answer controls.
5. Feedback and next action.

The notation must remain the dominant visual element.

### 7.2 Session Toolbar

Use a compact glass toolbar for:
- Question counter.
- Session timer, if enabled.
- Pause or exit control.

Avoid adding unnecessary statistics to this toolbar.

### 7.3 Musical Notation Area

The notation area must be visually stable and highly readable.

Rules:
- Render notation using SVG or a dedicated library such as VexFlow.
- Use clear, high-contrast staff lines.
- Keep clefs, noteheads, stems, and ledger lines correctly aligned.
- Center the note within the available area.
- Use a solid or nearly opaque background.
- Do not apply backdrop blur to the staff or notation itself.
- Do not use glass reflections behind musical symbols.
- Maintain consistent notation sizing between questions.
- Ensure notation remains readable in both themes.

The notation should feel like a clean sheet of music floating within the interface, not a glass object.

### 7.4 Answer Controls

Answer buttons may use a subtle glass-inspired treatment.

Rules:
- Use large, rounded controls.
- Keep answer labels prominent.
- Provide clear pressed and selected states.
- Use a subtle primary tint for the active state.
- Use success and error colors for feedback.
- Do not make answer buttons overly transparent.
- Keep all options equally easy to identify and tap.

### 7.5 Feedback

Correct answer:
- Display a subtle success highlight.
- Show a concise message such as "Correct".
- Use a small icon or visual indicator.
- Avoid excessive celebration effects.

Incorrect answer:
- Display a clear error state.
- Reveal the correct note.
- Avoid discouraging language.

Feedback should appear immediately without causing layout shifts.

### 7.6 Session Controls

- Use a compact glass control for pause or exit.
- Keep the main answer interaction more prominent.
- Confirm before discarding an active session.
- Do not interrupt normal practice with unnecessary dialogs.

---

## 8. Progress Screen

### 8.1 Visual Style

The Progress screen may use more glass surfaces than the Practice screen.

Use glass panels selectively for:
- Overall accuracy.
- Average response time.
- Questions answered.
- Correct streak.
- Weak-note analysis.

Do not put every metric into a separate floating card.

### 8.2 Charts

- Use simple, clean charts.
- Avoid excessive grid lines.
- Use consistent color semantics.
- Keep labels readable.
- Ensure charts adapt to both themes.
- Avoid displaying misleading statistics with insufficient sample sizes.

### 8.3 Empty State

- Explain that no practice history exists yet.
- Provide a clear action to start practicing.
- Do not display fabricated statistics.

---

## 9. Settings Screen

Use grouped settings with a combination of solid surfaces and subtle glass controls.

Groups:
- Practice preferences.
- Clef selection.
- Note range.
- Answer input.
- Appearance.
- Sound and feedback.
- Data management.

Rules:
- Use switches for binary settings.
- Use segmented controls for a small number of options.
- Use clear labels and descriptions.
- Persist settings automatically.
- Confirm destructive actions.
- Avoid unnecessary glass panels around simple settings rows.

---

## 10. Buttons and Interactive Components

### 10.1 Button Hierarchy

**Primary Button**
- Strong accent color.
- High contrast.
- Rounded shape.
- Used for important actions.

**Secondary Button**
- Glass or lightly tinted surface.
- Subtle border.
- Used for supporting actions.

**Tertiary Button**
- Transparent background.
- Minimal visual treatment.
- Used for low-priority actions.

### 10.2 Interaction States

Every interactive component must support:
- Default.
- Hover.
- Pressed.
- Focused.
- Selected.
- Disabled.

### 10.3 Interaction Feedback

- Use subtle scale or opacity changes.
- Keep transitions around 120–200 ms.
- Avoid spring animations that feel exaggerated.
- Do not delay user actions for animation completion.

---

## 11. Motion and Animation

### 11.1 Motion Philosophy

Motion should make the interface feel fluid and responsive, not theatrical.

### 11.2 Recommended Transitions

| Interaction | Duration |
|---|---:|
| Button press | 100–150 ms |
| Glass surface state | 150–200 ms |
| Navigation change | 180–250 ms |
| Modal presentation | 200–280 ms |
| Question transition | 120–180 ms |

### 11.3 Animation Rules

- Prefer opacity, transform, and subtle scale transitions.
- Use spring-like easing only for selected interactions.
- Avoid continuous background animations.
- Avoid excessive blur animation due to performance cost.
- Respect `prefers-reduced-motion`.
- Keep practice feedback immediate.

---

## 12. Responsive Design

### 12.1 Mobile

- Mobile-first layout.
- Portrait orientation as the default.
- Floating bottom navigation.
- Large touch targets, minimum 44 × 44 px.
- Keep notation and answers visible without unnecessary scrolling.
- Respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
- Avoid glass elements overlapping the staff.

### 12.2 Tablet

- Center the practice area.
- Use additional space without stretching controls excessively.
- Maintain consistent glass material proportions.

### 12.3 Desktop

- Use a centered content layout.
- Support keyboard input.
- Use hover and focus states appropriately.
- Keep navigation compact.
- Avoid excessive floating panels.

---

## 13. Accessibility and Performance

### 13.1 Accessibility

- Use semantic HTML.
- Support keyboard navigation.
- Provide visible focus indicators.
- Maintain WCAG AA contrast.
- Do not use transparency as a substitute for clear visual hierarchy.
- Provide accessible labels for icon-only controls.
- Support reduced motion.
- Ensure notation has an accessible text description.

### 13.2 Performance

- Use `backdrop-filter` selectively.
- Limit the number of simultaneously blurred surfaces.
- Avoid deeply nested glass layers.
- Provide solid-color fallbacks when `backdrop-filter` is unavailable.
- Avoid large blur regions on low-powered devices.
- Ensure scrolling remains smooth.
- Test on actual iOS Safari and installed PWA mode.

### 13.3 Fallback Behavior

When glass effects are unsupported or disabled:
- Replace translucent backgrounds with solid theme-aware surfaces.
- Preserve borders, spacing, and hierarchy.
- Keep every interaction fully functional.
- Do not make the interface dependent on blur effects.

---

## 14. Technical Design Tokens

Centralize all visual properties in reusable design tokens.

Suggested token groups:

- `--color-*`
- `--glass-*`
- `--text-*`
- `--spacing-*`
- `--radius-*`
- `--shadow-*`
- `--blur-*`
- `--transition-*`
- `--z-index-*`

Suggested glass tokens:

```css
:root {
  --glass-primary-bg: rgba(255, 255, 255, 0.62);
  --glass-secondary-bg: rgba(255, 255, 255, 0.45);
  --glass-border: rgba(255, 255, 255, 0.65);
  --glass-blur: 22px;
  --glass-radius: 24px;
  --glass-shadow: 0 12px 32px rgba(20, 30, 60, 0.10);
}

[data-theme="dark"] {
  --glass-primary-bg: rgba(40, 46, 65, 0.68);
  --glass-secondary-bg: rgba(40, 46, 65, 0.48);
  --glass-border: rgba(255, 255, 255, 0.12);
  --glass-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
}

.glass-primary {
  background: var(--glass-primary-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--glass-radius);
  box-shadow: var(--glass-shadow);
}
```

The values above are initial design tokens. Refine them during implementation and visual testing.

Implementation rules:
- Never hardcode glass styles independently in multiple components.
- Use reusable glass variants.
- Keep business logic separate from visual styling.
- Keep notation rendering independent from the glass UI system.
- Provide solid fallbacks.
- Avoid applying `backdrop-filter` globally.

---

## 15. Design Acceptance Criteria

The design is acceptable when:

- The application clearly reflects an iOS 26 Liquid Glass-inspired visual language.
- Glass effects are selective and consistent.
- Navigation and floating controls feel lightweight and layered.
- The notation area remains clean, stable, and highly readable.
- Both Light and Dark themes look intentional.
- The UI works in installed iOS PWA mode and desktop browsers.
- Interactions feel fluid without becoming distracting.
- Glass effects do not significantly degrade performance.
- All important content remains readable without relying on transparency.
- The application still looks coherent when glass effects are unavailable.

## Final Design Principle

**Use Liquid Glass to make the interface feel alive. Keep the music notation clear so the learning experience stays focused.**
