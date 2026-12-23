/** Chapter opener, set like a magazine's: the title very large, its line at the far edge on a laptop. */
export default function ChapterHead({ id, title, line }: { id: string; title: string; line?: string }) {
  return (
    <header className="mb-8 flex flex-col gap-3 md:mb-14 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
      <h2 id={`${id}-title`} className="kz-h2 !text-[clamp(2.7rem,7.4vw,6.4rem)] !leading-[0.98]">
        {title}
      </h2>
      {line && <p className="max-w-[26rem] text-[1.05rem] leading-relaxed opacity-90 lg:pb-2 lg:text-[1.15rem]">{line}</p>}
    </header>
  );
}
