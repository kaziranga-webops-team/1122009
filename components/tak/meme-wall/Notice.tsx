"use client";

/** A slip from the Kaziranga Tak Times, for when the wall is empty or did not load. */
export default function Notice({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-12 max-w-lg -rotate-1 bg-[#f3ead6] p-6 text-center text-[#1c130c] shadow-[0_30px_50px_-25px_rgba(0,0,0,0.95)] sm:p-8">
      <p className="kz-label border-b-[3px] border-double border-[#1c130c] pb-2 text-[0.7rem]">The Kaziranga Tak Times</p>
      <h3 className="kz-display mt-4 text-[2rem]">{title}</h3>
      <p className="mt-3 text-[0.95rem] text-[#5e4a35]">{body}</p>
      <div className="mt-6 flex justify-center">{children}</div>
    </div>
  );
}
