# HealthNex Design System: Swiss Modernist & Institutional Authority

<!-- impeccable:design-schema 1 -->

## Brand & Visual Philosophy

HealthNex standardizes regional epidemiological surveillance, citizen health reporting, and clinical response. The interface avoids frivolous "AI startup" clichés—including floating neon blur blobs, pseudo-cyberpunk badges, gratuitous gradient text, and simulated particle fields.

Instead, the design embodies **Swiss Modernist Editorial Discipline** and **High-Stakes Institutional Authority** (modeled after WHO, CDC, NHS digital systems, and high-precision systems like Linear and Palantir Foundry). The aesthetic relies on crisp typography, disciplined 1px hairline structural partitioning, genuine semantic contrast, and high data density.

## Colors

The palette is anchored in an accessible, high-contrast spectrum engineered for rapid triage in both bright daylight field conditions and low-light clinical control rooms.

### Base Surfaces
- **Canvas (Light):** `#FAFAFA` (zinc-50)
- **Canvas (Dark):** `#09090B` (zinc-950)
- **Card / Surface (Light):** `#FFFFFF` with 1px solid `#E4E4E7` (zinc-200)
- **Card / Surface (Dark):** `#18181B` (zinc-900) with 1px solid `#27272A` (zinc-800)
- **Foreground / Text Primary (Light):** `#09090B` (zinc-950)
- **Foreground / Text Primary (Dark):** `#FAFAFA` (zinc-50)
- **Text Secondary / Muted:** `#71717A` (zinc-500)

### Institutional Semantic Roles
- **Primary / Brand:** `#0284C7` (Sky-600) — Used for primary interaction triggers, active tabs, and institutional verified states.
- **Normal / Contained:** `#059669` (Emerald-600) / Tint `#ECFDF5` — Verified health reports, stable metrics, active sensors.
- **Elevated / Warning:** `#D97706` (Amber-600) / Tint `#FFFBEB` — Cluster anomalies, pending verification queue, high turbidity warnings.
- **Critical / Outbreak:** `#DC2626` (Red-600) / Tint `#FEF2F2` — Epidemiological outbreaks, emergency containment triggers, hazardous water alerts.

## Typography

Hierarchy is established through scale, font weight, and spacing rather than color gradients.

- **Headlines & Body:** Geist / Inter Variable.
  - Page Titles: 28px–32px, font-bold, tracking-tight (`-0.02em`).
  - Section Headers: 18px–20px, font-semibold, tracking-tight (`-0.01em`).
  - Body Text: 14px–15px, font-normal, line-height 1.5–1.6, measure 65–75ch.
- **Data & Telemetry:** Monospace (`font-mono`, JetBrains Mono or Geist Mono).
  - Reserved strictly for real data: timestamps, incident IDs, biometric telemetry, coordinate pairs, and numeric metrics. Never used decoratively.
  - Numeral alignment: `tabular-nums`.

## Elevation & Depth

- **Zero Drop-Shadow Halos:** Atmospheric zero-offset colored halos and heavy drop-shadows are prohibited.
- **1px Hairline Structural Partitioning:** Cards and panels are bounded by clean 1px hairline rules (`border border-border/70`).
- **Surface Elevation:** Modals and flyouts use flat raised card surfaces (`bg-card border border-border`) with a subtle 12px diffuse shadow and clean scrim backdrop (`bg-black/60`).

## Shapes & Geometry

- **Standard Containers:** `rounded-xl` (12px) to `rounded-2xl` (16px) for major cards and panels.
- **Nested Controls & Badges:** `rounded-lg` (8px) for buttons, inputs, and chips.
- **No Pill Costumes:** Badges use structured rectangular chips with small radii (`rounded-md`, 4px–6px) rather than oversized organic pills.

## Craft Floor Prohibitions (Zero-Tolerance AI Clichés)
1. **No Gradient Text:** Never use `bg-clip-text text-transparent bg-gradient-to-...`. Emphasis comes strictly from weight, size, or crisp color.
2. **No Neon Blur Orbs:** Prohibit `rounded-full blur-[100px]` floating background blobs.
3. **No Decorative Monospace:** Monospace is reserved for measurements, code, and telemetry—never for marketing labels or greetings.
4. **No Fabricated Metrics:** Never display fake statistics (e.g., "99.9% uptime", "< 1s response") without real instrumentation backing.
5. **Strict RBAC Visual Gating:** Never render controls, logs, or metrics designated for a higher privilege tier to lower privilege users.
