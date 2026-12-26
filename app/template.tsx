import PageTransition from "@/components/shared/PageTransition";

// template.tsx remounts when the first part of the address changes, which is
// what plays the transition between pages. The page's resting state is always
// visible: if the animation never runs (a backgrounded tab), nothing is lost.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
