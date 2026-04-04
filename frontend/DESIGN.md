```markdown
# Design System Strategy: The Kinetic Sentinel

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Kinetic Sentinel."** 

This is not a static dashboard; it is a high-precision, military-grade instrument that breathes with the data it monitors. We are moving away from the "SaaS template" aesthetic to create a digital command center that feels authoritative, urgent, and deeply layered. 

To achieve this, we break the traditional rigid grid through **intentional asymmetry** and **tonal depth**. We use technical typography to evoke aerospace HUDs and high-contrast scales to ensure critical information—like a disaster detection event—commands immediate cognitive priority. The system relies on "Physicality of Light," where elements don't just sit on a screen; they emit or reflect the data they represent.

---

## 2. Colors: Tonal Warfare
Our palette is rooted in the deep void of tactical night operations. 

*   **Primary (`#4edea3`):** Emerald Green. This is "System Nominal." It should be used sparingly for high-success states or active tracking.
*   **Secondary (`#ffb95f`):** Amber. This is "Unverified/Caution." It represents the friction of the unknown.
*   **Tertiary (`#ffb3ad`):** Crimson. This is "Critical/Action Required." 
*   **Neutrals:** The background (`#0b1326`) acts as the "Dark Matter" of the interface, holding the glow of the data.

### The "No-Line" Rule
Standard 1px borders are prohibited for sectioning. They create visual noise that distracts from critical data. Boundaries must be defined through:
1.  **Background Shifts:** Place a `surface-container-low` card on a `surface` background to create a "soft" edge.
2.  **Tonal Transitions:** Use a 4px gap of `surface-container-lowest` to define the gutter between modular widgets.

### Surface Hierarchy & Nesting
Treat the UI as a series of stacked tactical layers. 
*   **Base:** `surface-dim` (`#0b1326`).
*   **Level 1 (Sections):** `surface-container-low` (`#131b2e`).
*   **Level 2 (Active Widgets):** `surface-container-high` (`#222a3d`).
*   **Level 3 (Interacting/Modals):** `surface-container-highest` (`#2d3449`).

### The "Glass & Gradient" Rule
Floating elements (modals, tooltips, active status widgets) must utilize Glassmorphism. Use the `surface-container-highest` token at 60% opacity with a `backdrop-blur` of 12px–20px. 
**Signature Texture:** Main CTAs should use a linear gradient from `primary` to `primary-container` at a 135-degree angle to provide "soul" and a sense of energy flow.

---

## 3. Typography: The Technical Blueprint
The typography strategy pairs the brutalist, geometric nature of **Space Grotesk** with the humanistic clarity of **Manrope**.

*   **Display & Headline (Space Grotesk):** Use these for data points and system statuses. The wide apertures and technical feel mirror a flight computer. 
    *   *Strategy:* Use `display-lg` for large-scale disaster counts to make the numbers feel like monumental events.
*   **Title & Body (Manrope):** Use these for narrative data and descriptions. Manrope’s balanced proportions ensure readability during high-stress monitoring.
*   **Labels (Space Grotesk):** All labels (`label-md`, `label-sm`) must be in All-Caps with a `0.05em` letter spacing to reinforce the military-grade aesthetic.

---

## 4. Elevation & Depth: Tonal Layering
We do not use shadows to mimic "paper." We use light to mimic "projection."

*   **The Layering Principle:** Depth is achieved by stacking containers. A `surface-container-lowest` card placed inside a `surface-container-high` module creates a recessed "input bay" feel without a single border.
*   **Ambient Glows:** For "floating" components like active alerts, replace traditional drop shadows with an **Ambient Glow**. Use a shadow with a 24px blur, 0% spread, and the `surface-tint` color at 8% opacity.
*   **The "Ghost Border" Fallback:** When separation is functionally required (e.g., overlapping video feeds), use a **Ghost Border**. This is a 1px stroke using the `outline-variant` token at **15% opacity**. It should be felt, not seen.
*   **Glassmorphism:** Use `surface-variant` with a 40% alpha and a heavy backdrop blur to signify "temporary" or "augmented" information layers.

---

## 5. Components

### Buttons: The Kinetic Trigger
*   **Primary:** Gradient of `primary` to `primary-container`. High-contrast `on-primary` text. No border.
*   **Secondary (Tactical):** Ghost Border (15% `outline`) with a subtle `surface-container-high` background. On hover, increase background opacity to 100%.
*   **Tertiary (Alert):** Use `tertiary-container` text with no background. Add a 2px `tertiary` left-border accent to signify urgency.

### Status Widgets: Modular HUDs
*   Widgets must not have borders. Use `surface-container` as the base.
*   **The Neon Accent:** A 2px height "Power Rail" (gradient of the status color) should run along the top edge of the widget to immediately communicate health (Emerald, Amber, or Crimson).

### Video Placeholders: The Recon Feed
*   Background: `surface-container-lowest`.
*   Overlay: A subtle scanline pattern (1px repeating transparent/black lines at 5% opacity).
*   Corner Accents: Use `outline` color for "L-shaped" corner brackets to frame the feed, reinforcing the "targeting" metaphor.

### Input Fields: Command Entry
*   Background: `surface-container-low` (recessed).
*   Active State: No change in border color. Instead, use a 1px "Neon Underline" of `primary` and a subtle `primary` glow on the text cursor.

---

## 6. Do's and Don'ts

### Do:
*   **Do** use vertical whitespace (`spacing-8` or `spacing-12`) instead of divider lines to separate list items.
*   **Do** use `Space Grotesk` for all numerical data to ensure "tabular lining" alignment.
*   **Do** lean into asymmetry. A sidebar that doesn't reach the bottom of the screen, or a widget that slightly overlaps another, creates a custom "Command Center" feel.

### Don't:
*   **Don't** use 100% white. Use `on-surface-variant` for secondary text and `on-surface` for primary. Pure white breaks the dark-mode immersion.
*   **Don't** use standard "Rounded" corners. Stick to the `sm` (0.125rem) or `md` (0.375rem) scale. Avoid `xl` or `full` except for status pips; the system should feel sharp and precise.
*   **Don't** use "Drop Shadows" that are black. If an element needs to lift, it should "glow" with its underlying container's tint.

---
*Note: This design system is a living protocol. Every pixel must serve the mission of detection and response. If a design element does not contribute to the speed of data comprehension, it is noise—eliminate it.*```