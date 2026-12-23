'use client';

/**
 * The top of Home: a greeting by the hour and today's date, as plain words.
 * No box, picture or pattern: the member's next event must be the first
 * thing that catches the eye.
 */
export function Greeting({ name }: { name: string }) {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 5 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <header>
      <h1 className="font-display text-title-lg font-extrabold leading-tight text-ink">
        {greeting}, {name}
      </h1>
      <p className="mt-0.5 text-body text-ink-muted">
        {new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' }).format(now)}
      </p>
    </header>
  );
}
