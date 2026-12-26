import { readdirSync } from "node:fs";

// Demo mode, decided as lib/core/mode.ts decides it.
const { NEXT_PUBLIC_USE_MOCK_FIREBASE: mock, NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
const demoMode = mock === "true" || (mock !== "false" && !(url && key));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A second dev server (the demo-mode preview in .claude/launch.json) builds
  // into its own folder, so it can run beside the usual one.
  distDir: process.env.NEXT_DIST_DIR || ".next",

  // Which community logos exist; one added to the folder shows from the next build.
  env: { COMMUNITY_LOGOS: readdirSync("public/images/communities").filter((f) => f.endsWith(".png")).join(",") },

  // The live site leaves the demo data out of its code altogether.
  turbopack: demoMode ? {} : { resolveAlias: { "@/lib/portal/firebase/mockStore": "./lib/portal/firebase/mockStoreOff.ts" } },

  // The app uses plain <img> tags (not next/image), but allow common remote
  // image hosts in case next/image is adopted later.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "drive.google.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },

  // The Resource hub and Notes became one Study zone; old links still land.
  async redirects() {
    return [
      { source: "/hub", destination: "/study", permanent: true },
      { source: "/hub/:path*", destination: "/study/:path*", permanent: true },
      { source: "/resources", destination: "/study/notes", permanent: true },
      // The gallery page is gone: meetup posters live on /meetups (by region)
      // and every photo, meme and sticker on the Kaziranga Tak meme wall.
      { source: "/gallery", has: [{ type: "query", key: "tab", value: "meetups" }], destination: "/meetups#regions", permanent: true },
      { source: "/gallery", destination: "/tak#memes", permanent: true },
      { source: "/gallery/:path*", destination: "/tak#memes", permanent: true },
      // Old portal addresses. Not permanent: the organiser dashboards may take
      // /admin and /super-admin back as real pages.
      { source: "/my-registrations", destination: "/dashboard/my-registrations", permanent: false },
      { source: "/notifications", destination: "/dashboard/notifications", permanent: false },
      { source: "/profile", destination: "/dashboard/profile", permanent: false },
      { source: "/admin/content", destination: "/admin/content/council_members", permanent: false },
      { source: "/super-admin", destination: "/super-admin/dashboard", permanent: false },
      { source: "/super-admin/tenures", destination: "/super-admin/dashboard", permanent: false },
      { source: "/super-admin/archived-users", destination: "/super-admin/historical-users", permanent: false },
    ];
  },

  // Ported from the old vercel.json: let crawlers index everything and serve
  // sitemap.xml with the right content type.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "all" },
          // Browser protections for every page. No Cross-Origin-Opener-Policy:
          // Google sign-in opens a pop-up that has to talk back to the page.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          { key: "Content-Type", value: "application/xml; charset=utf-8" },
          {
            key: "Cache-Control",
            value: "public, max-age=86400, s-maxage=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
