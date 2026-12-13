'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { fetchCouncil, getCachedCouncil, toDirectImageUrl, type CouncilRow } from '@/lib/content/api';
import { currentCouncil, regionFromRole } from '@/lib/council/council';
import { toRegion } from '@/lib/portal/regions';

interface RC {
  name: string;
  phone: string;
  email: string;
  image: string;
}

const digits = (p: string) => p.replace(/[^\d+]/g, '');
const whatsapp = (p: string) => {
  let d = p.replace(/\D/g, '');
  if (d.length === 10) d = `91${d}`;
  return `https://wa.me/${d}`;
};

/** This year's RCs for a region, from the public council list. */
function rcsFor(rows: CouncilRow[], region: string): RC[] {
  return currentCouncil(rows)
    .filter((r) => regionFromRole(String(r.Role || '')) === region)
    .map((r) => ({
      name: String(r.Name || '').trim(),
      phone: String(r.Phone || '').trim(),
      email: String(r.Email || '').trim(),
      image: toDirectImageUrl(String(r['Image URL'] || ''), 200),
    }))
    .filter((r) => r.name);
}

/** A small contact button: 44px target, icon only, named for screen readers. */
function ContactButton({ href, label, icon: Icon, external = false }: { href: string; label: string; icon: React.ElementType; external?: boolean }) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="grid h-11 w-11 place-items-center rounded-[8px] bg-surface-sunken text-ink-muted transition-colors hover:bg-brand/10 hover:text-brand"
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </a>
  );
}

/**
 * The member's regional coordinator, with a way to reach them straight away.
 * A member who has not set a region is asked to, since that is what decides it.
 */
export const YourRC: React.FC<{ region?: string }> = ({ region: raw }) => {
  const region = toRegion(raw);
  const [rows, setRows] = useState<CouncilRow[]>(() => getCachedCouncil() || []);

  useEffect(() => {
    let live = true;
    fetchCouncil()
      .then((r) => live && setRows(r))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!region || region === 'Other') {
    return (
      <p className="flex flex-wrap items-center gap-x-2 rounded-[12px] border border-dashed border-hairline-strong px-4 py-2.5 text-[0.8125rem] text-ink-muted">
        <span className="font-semibold text-ink">Your regional coordinator:</span>
        <span>
          add your region in your{' '}
          <Link href="/dashboard/profile" className="font-semibold text-ink underline underline-offset-4">
            profile
          </Link>{' '}
          to see them.
        </span>
      </p>
    );
  }

  const rcs = rcsFor(rows, region);
  if (!rcs.length) return null;

  // A small profile row: who your RC is and how to reach them, no more.
  // Radii: card 16px with 8px padding, so the photo is 8px.
  return (
    <section aria-label={`Your regional coordinator in ${region}`} className="rounded-[16px] border border-hairline bg-surface-raised p-2">
      <ul className="divide-y divide-hairline">
        {rcs.map((rc) => (
          <li key={rc.name} className="flex items-center gap-3 p-1.5">
            <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-[8px] bg-surface-sunken">
              {rc.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={rc.image} alt="" loading="lazy" className="h-full w-full object-cover object-[50%_70%]" />
              ) : (
                <span className="grid h-full w-full place-items-center text-[1rem] font-bold text-ink-muted">{rc.name.charAt(0)}</span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.9375rem] font-semibold text-ink">{rc.name}</span>
              <span className="block truncate text-[0.8125rem] text-ink-muted">Your regional coordinator, {region}</span>
            </span>
            <span className="flex shrink-0 gap-1.5">
              {rc.phone && <ContactButton href={whatsapp(rc.phone)} external label={`WhatsApp ${rc.name}`} icon={MessageCircle} />}
              {rc.phone && <ContactButton href={`tel:${digits(rc.phone)}`} label={`Call ${rc.name}`} icon={Phone} />}
              {rc.email && <ContactButton href={`mailto:${rc.email}`} label={`Email ${rc.name}`} icon={Mail} />}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
