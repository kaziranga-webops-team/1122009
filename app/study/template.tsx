import PageTransition from "@/components/shared/PageTransition";

// Inside the Study zone only the tool changes: the header stays mounted and
// this plays the transition on the page under it.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition part>{children}</PageTransition>;
}
