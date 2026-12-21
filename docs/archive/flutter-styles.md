> **Archived.** This describes the styling of the Scout **Flutter** mobile app at an
> earlier point in time. It does not describe the web app. For the web design
> system see `/design.md`.

# Styles Reference

This document captures the styling system currently present in this Flutter app.

It is intended to be:
- Human-readable: easy to scan when designing or refactoring UI
- LLM-readable: explicit enough to act as a source of truth for future edits

## Scope

This document reflects styling found in:
- `lib/core/theme.dart`
- `lib/main.dart`
- screen and widget-level inline styling in `lib/**/*.dart`

It describes:
- Colors
- Fonts and text styles
- Shapes and corner radii
- Shadows
- Gradients
- Global theme defaults
- Common component patterns
- Important one-off exceptions

## Styling Summary

- Design system style: soft, muted, light-theme-first Material 3
- Primary font: `Inter` via `google_fonts`
- Primary palette: earthy green, warm pink, neutral graphite
- Surfaces: mostly off-white and white with low-contrast borders
- Elevation: visually flat; depth comes from soft shadows instead of Material elevation
- Accent treatment: peach/coral identity gradients and dark text blocks

## App Theme Entry Points

- App theme is applied in `lib/main.dart` through `AppTheme.light`
- Central theme and color tokens live in `lib/core/theme.dart`

## Source Of Truth

Use this priority order when interpreting styling:

1. `lib/core/theme.dart`
2. Screen/widget-level explicit inline styles
3. Material defaults only when neither of the above override them

## Colors

### Canonical Color Tokens

These are the real color values defined in `AppColors`.

| Token | Hex | Role |
|---|---|---|
| `graphite` | `#333333` | Primary dark neutral, major text/icons |
| `hunterGreen` | `#455C3E` | True primary theme color |
| `whiteSmoke` | `#F5F5F5` | Default page/surface background |
| `celadon` | `#ACC8A3` | Soft green accent/surface |
| `rosyTaupe` | `#D19FA5` | Warm secondary accent |
| `coral` | `#E07070` | Error/destructive/accent |
| `success` | `#4CAF50` | Positive state |
| `white` | `#FFFFFF` | Pure white cards/text on dark surfaces |
| `alabasterGrey` | `#E8EDE7` | Card neutral / divider-adjacent surface |
| `dustGrey` | `#D0DAD0` | Border/divider neutral |
| `silver` | `#888888` | Secondary text |
| `black` | `#1C1C1C` | Shadow base / dark overlay base |

### Semantic Aliases

Many semantic names map to the same base colors.

| Alias | Resolves To | Effective Hex |
|---|---|---|
| `offWhite` | `whiteSmoke` | `#F5F5F5` |
| `ghostWhite` | `whiteSmoke` | `#F5F5F5` |
| `floralWhite` | `whiteSmoke` | `#F5F5F5` |
| `softLinen` | `whiteSmoke` | `#F5F5F5` |
| `platinum` | `celadon` | `#ACC8A3` |
| `skyBlue` | `celadon` | `#ACC8A3` |
| `carbonBlack` | `graphite` | `#333333` |
| `deepBlue` | `graphite` | `#333333` |
| `darkGrey` | `graphite` | `#333333` |
| `rosyGranite` | `graphite` | `#333333` |
| `peach` | `rosyTaupe` | `#D19FA5` |
| `grey` | `silver` | `#888888` |
| `lightGrey` | `dustGrey` | `#D0DAD0` |

### Color Usage Patterns

- Main text/headings/icons: usually `graphite`-family aliases
- Page backgrounds: almost always `offWhite` / `ghostWhite` / `floralWhite`
- White cards: `white`
- Muted cards and chips: `alabasterGrey` and `celadon`
- Positive status: `success`
- Destructive/error/snackbar: `coral`
- Secondary helper text: `grey`

### Raw Non-Token Colors

These appear outside the token system.

| Value | Usage |
|---|---|
| `#4285F4` | Blue `G` glyph for the Google button icon |
| `transparent` | Used in image scrims and overlays |

### Opacity Variants In Use

Token colors are commonly reused with alpha via `withValues(alpha: ...)`.

Observed alpha values:

`0.04`, `0.05`, `0.06`, `0.08`, `0.10`, `0.12`, `0.15`, `0.20`, `0.30`, `0.40`, `0.50`, `0.60`, `0.70`, `0.75`, `0.80`, `0.85`

Typical meaning:

- `0.04` to `0.06`: subtle shadow
- `0.10` to `0.15`: stronger surface shadow or overlay
- `0.50` to `0.75`: image scrim overlays
- `0.80` to `0.85`: softened white text over imagery

## Typography

### Font Family

- Primary and effectively only app font: `Inter`
- Implemented through `GoogleFonts.inter(...)`
- Global text theme: `GoogleFonts.interTextTheme()`

No local asset fonts are declared in `pubspec.yaml`.

### Font Sizes Found In Code

Observed explicit text sizes:

`10`, `11`, `12`, `13`, `14`, `15`, `16`, `17`, `18`, `20`, `22`, `24`, `26`, `28`, `38`, `48`, `64`, `72`, `80`

### Font Weight Values Found

Observed weights:

- `w400`
- `w500`
- `w600`
- `w700`
- `w800`

### Letter Spacing Values Found

Observed explicit letter spacing:

- `-2.0`
- `-1.5`
- `-0.5`
- `1.0`
- `1.5`
- `2.0`

Usage pattern:

- Negative letter spacing is used for large display/brand headings
- Positive letter spacing is used for labels, badges, and splash branding

### Text Line Heights Found

Observed explicit text heights:

- `1.2`
- `1.4`
- `1.5`
- `1.6`

Usage pattern:

- `1.2`: compact section headers / step headers
- `1.4`: denser secondary content
- `1.5`: most body/helper/explanatory text
- `1.6`: slightly more open marketing/detail copy

### Practical Typography Scale

This is the actual recurring scale in the app.

| Role | Typical Size | Typical Weight |
|---|---|---|
| Fine caption / metadata | `10-12` | `w400-w600` |
| Small labels / chips | `11-13` | `w500-w700` |
| Body text | `14` | `w400-w600` |
| Subsection titles | `15-17` | `w600-w700` |
| Card / modal titles | `18-24` | `w700` |
| Step headers | `26-28` | `w700` |
| Avatar initials / hero numerals | `38-80` | `w700-w800` |
| Brand display headings | `48-64` | `w700` |

## Global Theme Defaults

These values come from `AppTheme.light`.

### Material Setup

- `useMaterial3: true`
- Light color scheme only

### ColorScheme

| Property | Value |
|---|---|
| `primary` | `hunterGreen` |
| `secondary` | `celadon` |
| `error` | `coral` |
| `surface` | `whiteSmoke` |
| `onPrimary` | `whiteSmoke` |
| `onSecondary` | `graphite` |
| `onSurface` | `graphite` |

### Scaffold

- `scaffoldBackgroundColor: whiteSmoke`

### AppBarTheme

- Background: `whiteSmoke`
- Foreground: `graphite`
- Elevation: `0`
- Title centered: `true`
- Title text: `Inter`, `18`, `w600`, `graphite`

### ElevatedButtonTheme

- Background: `hunterGreen`
- Foreground: `whiteSmoke`
- Minimum size: `double.infinity x 52`
- Radius: `12`
- Text: `Inter`, `16`, `w600`

### OutlinedButtonTheme

- Foreground: `hunterGreen`
- Minimum size: `double.infinity x 52`
- Border: `hunterGreen`, width `1.5`
- Radius: `12`
- Text: `Inter`, `16`, `w600`

### InputDecorationTheme

- Filled: `true`
- Fill color: `whiteSmoke`
- Radius: `12`
- Default border: `dustGrey`
- Enabled border: `dustGrey`
- Focused border: `hunterGreen`, width `2`
- Content padding: horizontal `16`, vertical `14`

### CardTheme

- Background: `alabasterGrey`
- Elevation: `0`
- Radius: `16`

### ChipTheme

- Background: `celadon`
- Label text: `Inter`, `12`, `graphite`
- Radius: `24`
- Padding: horizontal `12`, vertical `6`

## Shape Language

### Corner Radius Values Found

Observed explicit radii:

`4`, `8`, `9`, `10`, `12`, `13`, `14`, `16`, `20`, `24`

### Radius Semantics

| Radius | Typical Use |
|---|---|
| `4` | Progress bars / tiny indicators |
| `8` | Small labels and compact tags |
| `9-10` | Small media tiles / image placeholders |
| `12` | Inputs and form elements |
| `13-14` | Image picker thumbnails and campaign media cards |
| `16` | Standard cards / panels / stat blocks |
| `20` | Large content cards / pills / action surfaces |
| `24` | Chips, segmented selections, bottom input fields, dialogs |

### Special Bubble Radius Pattern

Chat bubbles use asymmetry rather than a single radius:

- Top-left: `18`
- Top-right: `18`
- Bottom-left: `18` or `4`
- Bottom-right: `4` or `18`

This creates sender/receiver directional tails without using actual tails.

## Shadows

The app is visually flat and uses shadows sparingly.

### Shadow Recipes Found

| Context | Color | Blur | Offset |
|---|---|---|---|
| Featured campaign card | `black @ 0.10` | `20` | `(0, 6)` |
| Standard surface cards | `black @ 0.04-0.05` | `8-10` | `(0, 2)` |
| Feed cards | `carbonBlack @ 0.06` | `12` | `(0, 4)` |
| Chat bubbles | `black @ 0.06` | `4` | `(0, 1)` |

### Shadow Style Notes

- No hard shadows
- No colored shadows beyond dark neutrals
- No use of Material elevation for visual hierarchy
- Surfaces rely on white backgrounds + rounded corners + subtle shadows

## Gradients

### Gradient Recipes Found

| Gradient | Usage |
|---|---|
| `peach -> coral` | Avatars, profile identity circles, creator/business identity surfaces |
| `deepBlue -> skyBlue` | Accent/brand badge treatment in `campaign_card` |
| `black @ 0.5 -> transparent` | Image scrim overlay |
| `carbonBlack @ 0.7 -> transparent` | Stronger image scrim overlay |
| `carbonBlack @ 0.75 -> transparent` | Strongest image scrim overlay |

### Gradient Direction

Observed directions:

- Identity gradients: default left-to-right / standard linear usage
- Image scrims: bottom-to-top to preserve text legibility over photos

## Surface Patterns

### Backgrounds

- App pages are predominantly `whiteSmoke`
- Some screen aliases use `offWhite`, `ghostWhite`, or `floralWhite`, but these all resolve to the same color

### Cards

Two dominant card styles exist:

1. White card
- Background: `white`
- Radius: `16` or `20`
- Shadow: subtle dark neutral shadow

2. Soft neutral card
- Background: `alabasterGrey` or `softLinen`
- Radius: `16` or `20`
- Usually low/no explicit shadow

### Overlay Surfaces

- Dark overlays on imagery use `black` or `carbonBlack` with alpha
- Text on overlays is usually white at full or reduced opacity

## Common Component Styling

### Buttons

Global primary button:

- Background: `hunterGreen`
- Text: `whiteSmoke`
- Radius: `12`
- Height: `52`

Common local override buttons:

- `deepBlue` background for action CTAs, dialogs, or page-local primary actions
- `coral` background for destructive actions

### Chips / Pills / Small Tags

Common treatments:

- Backgrounds: `celadon`, `alabasterGrey`, `peach @ low alpha`, `carbonBlack`
- Text sizes: `11-13`
- Weight: `w600-w700`
- Radius: `20-24`

### Inputs

Default form system:

- Filled inputs
- Light background
- Subtle grey borders
- Green focused state
- Generous horizontal padding

Additional input patterns:

- Prefix icons are common
- Large rounded message input in chat uses radius `24`

### App Bars

Screen app bars are very consistent:

- Same background as page background
- Elevation `0`
- Dark text/icons
- Simple back/close icons

### Dialogs / Bottom Sheets / Empty States

Recurring pattern:

- White surface
- Radius `20-24`
- Strong title `20-26`, `w700`
- Secondary explanatory text `14`, `grey`, `height 1.5`

### Avatars

Common fallback avatar style:

- Circular shape
- Gradient fill: `peach -> coral`
- Large white initial

Common sizes observed:

- `46`
- `56`
- `90`
- `96`

## Status And Semantic Styling

### Positive / Success

- Color: `success`
- Used for success badges, status labels, confirmation accents

### Warning / Destructive / Error

- Color: `coral`
- Used for snackbars, destructive actions, dismiss/reject actions

### Secondary / Passive

- Color: `grey`
- Used for helper text, metadata, timestamps, empty-state descriptions

## Screen-Level Style Exceptions

These are important because they are real styling behavior, even if they do not belong to the central theme.

### Google Button Icon

- The Google icon is not an SVG or branded image
- It is rendered as a text `G`
- Color: `#4285F4`
- Font: `16`, `w700`

### Date Picker Theming

Date pickers are locally wrapped in a temporary theme:

- `ColorScheme.light(primary: deepBlue)`

This appears in business campaign builder/edit flows.

### Slider Styling

Creator onboarding slider overrides:

- Active track: `peach`
- Inactive track: `lightGrey`
- Thumb: `peach`
- Overlay: `peach @ 0.15`

### Switch Styling

Creator availability switch uses:

- Active thumb: `peach`
- Active track: `peach @ 0.4`

### Image Scrims

Multiple screens use explicit image-legibility scrims instead of a shared helper.

This is a recurring style primitive:

- Dark neutral at medium/high alpha
- Fade to transparent upward
- White or off-white foreground text on top

## Spacing And Layout Rhythm

Spacing is not centralized in a token file, but repeated values reveal a system.

### Frequently Repeated Spacing Values

Observed recurring values:

`3`, `4`, `6`, `8`, `10`, `12`, `14`, `16`, `18`, `20`, `24`, `28`, `32`, `36`, `40`

### Common Usage Rhythm

| Value | Typical Use |
|---|---|
| `3-4` | Tiny separations, indicators, close-button insets |
| `6-8` | Label spacing, compact vertical rhythm |
| `10-12` | Tight card padding and metadata spacing |
| `14-16` | Standard content padding |
| `18-20` | Larger cards, block separation |
| `24-32` | Section spacing, modal spacing, onboarding steps |
| `36-40` | Major section separation / empty-state breathing room |

## Icon Styling

### Common Icon Sizes

Observed sizes:

`12`, `13`, `14`, `16`, `18`, `20`, `22`, `26`, `56`, `64`, `72`

### Common Icon Colors

- `graphite` family for primary interactive icons
- `grey` / `lightGrey` for supporting icons
- `white` on dark buttons / dark overlays
- `peach` or `coral` for emphasis
- `success` for positive states

## Visual Character

If reproducing or extending the app visually, keep these principles:

- Prefer soft muted colors over saturated colors
- Keep surfaces light and calm
- Use dark neutrals for text instead of pure black
- Use peach/coral gradients for identity elements
- Prefer rounded geometry
- Prefer subtle shadows over strong elevation
- Keep typography clean, modern, and restrained with `Inter`
- Use white text over dark imagery scrims

## Recommended Reuse Rules

When adding new UI, prefer these defaults:

- Background: `AppColors.offWhite`
- Primary text/icon: `AppColors.deepBlue` or `AppColors.carbonBlack`
- Secondary text: `AppColors.grey`
- Card background: `AppColors.white`
- Primary CTA: global `ElevatedButtonTheme`
- Form fields: global `InputDecorationTheme`
- Standard panel radius: `16`
- Standard pill radius: `20` or `24`
- Fallback avatar: `peach -> coral` gradient
- Success state: `AppColors.success`
- Error/destructive state: `AppColors.coral`

## Consolidation Opportunities

These are not current behavior changes. They are documentation notes about the current styling system.

- Several semantic colors resolve to the same underlying hex values
- `deepBlue` is not blue; it is `graphite`
- Background aliases all resolve to `whiteSmoke`
- Many radii and text styles are repeated inline and could be tokenized later
- Image scrim gradients are repeated and could become a reusable helper
- Avatar gradient styling is repeated and could become a shared component

## Machine-Readable Snapshot

```yaml
theme:
  mode: light
  material: material3
  font_family: Inter
  scaffold_background: "#F5F5F5"

colors:
  graphite: "#333333"
  hunterGreen: "#455C3E"
  whiteSmoke: "#F5F5F5"
  celadon: "#ACC8A3"
  rosyTaupe: "#D19FA5"
  coral: "#E07070"
  success: "#4CAF50"
  white: "#FFFFFF"
  alabasterGrey: "#E8EDE7"
  dustGrey: "#D0DAD0"
  silver: "#888888"
  black: "#1C1C1C"

aliases:
  offWhite: whiteSmoke
  ghostWhite: whiteSmoke
  floralWhite: whiteSmoke
  softLinen: whiteSmoke
  platinum: celadon
  skyBlue: celadon
  carbonBlack: graphite
  deepBlue: graphite
  darkGrey: graphite
  rosyGranite: graphite
  peach: rosyTaupe
  grey: silver
  lightGrey: dustGrey

typography:
  family: Inter
  sizes: [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 38, 48, 64, 72, 80]
  weights: [w400, w500, w600, w700, w800]
  line_heights: [1.2, 1.4, 1.5, 1.6]
  letter_spacing: [-2.0, -1.5, -0.5, 1.0, 1.5, 2.0]

shape:
  radii: [4, 8, 9, 10, 12, 13, 14, 16, 20, 24]

effects:
  shadows:
    - {color: "#1C1C1C", alpha: 0.10, blur: 20, offset: [0, 6]}
    - {color: "#1C1C1C", alpha: 0.05, blur: 8, offset: [0, 2]}
    - {color: "#333333", alpha: 0.06, blur: 12, offset: [0, 4]}
    - {color: "#1C1C1C", alpha: 0.06, blur: 4, offset: [0, 1]}
  gradients:
    - [peach, coral]
    - [deepBlue, skyBlue]
    - [black@0.5, transparent]
    - [carbonBlack@0.7, transparent]
    - [carbonBlack@0.75, transparent]
```

## Final Interpretation

The app does not have a large design token system. It has:

- One real font family
- A small effective palette
- A mostly consistent rounded-card language
- Heavy reliance on inline `GoogleFonts.inter(...)`
- Repeated but recognizable local patterns for avatars, chips, scrims, and white cards

If this file is used as the source for future cleanup, preserve actual current behavior before introducing new tokens or renaming semantics.
