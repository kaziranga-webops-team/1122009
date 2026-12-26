/** The portal's sections. They share one shell, mounted once while you move between them. */
const PORTAL_SHELL = ["/dashboard", "/admin", "/super-admin"];

/** Is this address inside the portal's shell (not the website, sign-in or a form)? */
export const isPortalPath = (pathname: string) => PORTAL_SHELL.some((p) => pathname === p || pathname.startsWith(p + "/"));
