'use client';

import { ExternalLink, UserCheck } from 'lucide-react';
import { Card } from '@/components/portal/ui/Card';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';

// Guest and judge cards as they will appear on the event page.
export function PreviewGuests({ guests }: { guests: any[] }) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="ed-subhead text-ink flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-accent" />
          <span>Guests & Speakers ({guests.length})</span>
        </h3>
        <span className="text-caption text-ink-faint italic">Preview Mode</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {guests.map((g: any, gIdx: number) => (
          <div
            key={g.id || gIdx}
            className="p-3.5 rounded-xl bg-surface-raised border border-hairline/80 space-y-2"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {g.photoUrl ? (
                  <img
                    src={getOptimizedImageUrl(g.photoUrl) || g.photoUrl}
                    alt={g.name}
                    className="w-10 h-10 rounded-[10px] object-cover border border-hairline shrink-0"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-10 h-10 rounded-[10px] bg-brand-soft flex items-center justify-center text-accent font-bold text-caption shrink-0 border border-hairline">
                    {g.name ? (
                      g.name.charAt(0).toUpperCase()
                    ) : (
                      <UserCheck className="w-4 h-4" />
                    )}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-caption font-bold text-ink truncate">
                    {g.name}
                  </h4>
                  {g.designation && (
                    <p className="text-caption font-semibold text-accent truncate">
                      {g.designation}
                    </p>
                  )}
                </div>
              </div>
              {g.socialLinks && (
                <a
                  href={g.socialLinks}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-ink-muted hover:text-ink-muted dark:hover:text-white shrink-0"
                  title="View Profile / Socials"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            {g.about && (
              <p className="text-caption text-ink-muted/80 leading-relaxed line-clamp-3">
                {g.about}
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
