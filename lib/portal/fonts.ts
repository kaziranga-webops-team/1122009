/**
 * The portal speaks in the house's own voices: Yatra One for display and
 * Mukta to read by, with Akasha for signwriter labels. All three are already
 * loaded site-wide (Yatra One and Mukta in app/layout.tsx as --font-yatra and
 * --font-mukta, Akasha by @font-face in styles/site/kz.css), and `.ed-app` in the portal styles
 * picks them up, so the portal loads no faces of its own.
 *
 * The export stays so app/providers.tsx keeps compiling; it adds no classes.
 */
export const portalFontVars = '';
