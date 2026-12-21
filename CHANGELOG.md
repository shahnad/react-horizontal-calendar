# Changelog

## 2.0.1

- **Fix:** with `style.css`, the calendar no longer turns dark on light pages when the OS is in dark mode. Dark mode is now opt-in: add a `.dark` class on an ancestor, or use the new `colorScheme` prop (`'light' | 'dark' | 'auto'`).
- **Fix:** the calendar no longer stretches CSS grid / flex parents to ~400,000px (which also showed dates from 10 years ago). The scroll viewport now uses `contain: inline-size`.
- **Fix:** better dark-mode contrast. Today/selected dates use a lighter accent (`--hc-a-text`) on dark backgrounds instead of the raw accent color.
- **Fix:** in apps without Tailwind, the editor inputs no longer overflow, form controls inherit the page font, and pill/card cells size correctly (a small reset scoped to the calendar, `box-sizing: border-box`).
- Docs: live demo links (GitHub Pages playground, StackBlitz, CodeSandbox, and a no-build CDN example for JSFiddle/CodePen).

## 2.0.0

- First release.
