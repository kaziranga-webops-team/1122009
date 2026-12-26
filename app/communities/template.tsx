import PageTransition from "@/components/shared/PageTransition";

// The site's own template does not remount between /communities and one
// community, so this one plays the same transition there.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
