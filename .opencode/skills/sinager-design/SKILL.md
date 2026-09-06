---
name: sinager-design
description: Use when editing, creating, or reviewing Vue components, CSS styles, or visual design in the SINAGER-SAT project. Ensures color consistency, proper use of CSS variables, and adherence to the project's design system. Trigger on keywords: color, style, CSS, theme, palette, badge, alert, button, background, border, font, spacing, layout, design, visual, theme.
---

# SINAGER-SAT Design System

## Palette (single source of truth)

All colors MUST come from `src/styles/global.css` `:root` variables. Never hardcode hex values in `<style>` sections.

```css
/* Primary - Navy Blue */
--primary: #1A365D;
--primary-light: #2563EB;
--primary-dark: #0F172A;
--primary-50: #EFF6FF;
--primary-100: #DBEAFE;
--primary-200: #BFDBFE;

/* Secondary */
--secondary: #1e293b;
--secondary-light: #334155;

/* Accent */
--accent: #f59e0b;
--accent-light: #fbbf24;
--accent-orange: #E67E22;
--accent-orange-light: #FFF7ED;

/* Semantic */
--success: #059669;
--success-light: #D1FAE5;
--success-dark: #15803d;
--warning: #D97706;
--warning-light: #FEF3C7;
--danger: #DC2626;
--danger-light: #FEE2E2;
--danger-dark: #b91c1c;
--info: #0284C7;
--info-light: #E0F2FE;
--purple: #7C3AED;
--purple-light: #EDE9FE;
--teal: #0F766E;
--teal-light: #F0FDFA;

/* Gray (slate scale) */
--gray-50: #F8FAFC;
--gray-100: #F1F5F9;
--gray-200: #E2E8F0;
--gray-300: #CBD5E1;
--gray-400: #94A3B8;
--gray-500: #64748B;
--gray-600: #475569;
--gray-700: #334155;
--gray-800: #1E293B;
--gray-900: #0F172A;

--white: #ffffff;
--bg: #F1F5F9;
--bg-card: #ffffff;
```

## Rules

### 1. Colors
- **NEVER** hardcode hex colors in `<style>` or `<style scoped>` sections
- Always use `var(--color-name)` references
- To add a new color: add it to `global.css :root` first, then reference it
- For ECharts/JS chart data, extract colors to a shared JS constants file

### 2. Buttons
- All buttons MUST have visible borders or contrasting backgrounds
- `.btn-primary`: solid primary bg, white text, no visible border needed
- `.btn-secondary`: white bg, gray border (`var(--gray-300)`)
- `.btn-ghost`: transparent bg, gray border (`var(--gray-200)`)
- `.btn-danger`: solid danger bg, white text, danger border
- `.btn-icon`: 32px circle, `var(--gray-200)` border minimum
- Hover states: darken background + add subtle shadow

### 3. Badges/Status
Use these exact mappings for consistency:
```
Enviado/Sent    → background: var(--primary-100); color: var(--primary-light)
En revision     → background: var(--warning-light); color: var(--warning)
Aprobado        → background: var(--success-light); color: var(--success)
Cerrado         → background: var(--gray-100); color: var(--gray-500)
Rechazado       → background: var(--danger-light); color: var(--danger)
Completado      → background: var(--success-light); color: var(--success)
Pendiente       → background: var(--warning-light); color: var(--warning)
```

### 4. Alerts
```
Info    → background: var(--primary-50); color: var(--primary-light); border-color: var(--primary-200)
Success → background: var(--success-light); color: var(--success); border-color: var(--success)
Warning → background: var(--warning-light); color: var(--warning); border-color: var(--warning)
Error   → background: var(--danger-light); color: var(--danger); border-color: var(--danger)
```

### 5. Inputs
- Border: `1.5px solid var(--gray-200)`
- Focus: `border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(37,99,235,0.12)`
- Error: `border-color: var(--danger); box-shadow: 0 0 0 3px var(--danger-light)`
- Background: `var(--white)`

### 6. Cards
- Background: `var(--bg-card)` (white)
- Border: `1px solid var(--gray-200)`
- Border radius: `var(--radius-md)` (10px)
- Shadow: `var(--shadow)`

### 7. Spacing
- Page padding: `32px` desktop, `16px` mobile
- Card padding: `24px`
- Section gap: `24px`
- Component gap: `16px`
- Small gap: `8px`

### 8. Typography
- Font: Inter (Google Fonts)
- Page title: `24px / 800 weight / -0.02em tracking`
- Section title: `18px / 700 weight`
- Body: `14px / 400 weight`
- Small/label: `12-13px / 600 weight`
- Badge: `11-12px / 700 weight`

## Checklist before committing style changes

1. Run `npx vite build` — must pass
2. Grep for hardcoded hex: `grep -rn '#[0-9a-fA-F]\{6\}' src/views/ src/components/ --include='*.vue'`
3. Every hex found must be either:
   - In a JS data array (chart colors, tool definitions) — acceptable
   - In a JS template string (inline HTML popups) — acceptable but prefer CSS classes
   - In `<style>` section — MUST be replaced with `var(--*)`
4. Check that new colors are added to `global.css :root` before use
5. Verify buttons have visible borders on light backgrounds
