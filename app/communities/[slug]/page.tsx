import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CommunityDetailPage from "@/components/communities/CommunityDetailPage";
import { COMMUNITIES, communityBySlug } from "@/lib/communities/communities";
import { communityHeads } from "@/lib/communities/heads";
import { keepLastGood } from "@/lib/content/lastGood";
import { getCouncil } from "@/lib/content/server";

export const revalidate = 300;

export function generateStaticParams() {
  return COMMUNITIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = communityBySlug((await params).slug);
  if (!c) return {};
  return {
    title: `${c.name} · Communities`,
    description: `${c.name} (${c.focus}) at Kaziranga House. ${c.line}`,
    alternates: { canonical: `/communities/${c.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!communityBySlug(slug)) notFound();
  const heads = communityHeads(await keepLastGood(getCouncil(), [])).filter((h) => h.slug === slug);
  return <CommunityDetailPage slug={slug} heads={heads} />;
}
