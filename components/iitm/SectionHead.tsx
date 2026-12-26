/** An IITM corner section's title and its one line. */
export default function SectionHead({ id, title, line }: { id: string; title: string; line: string }) {
  return (
    <div>
      <h2 id={id} className="kz-serif text-[1.8rem] leading-tight sm:text-[2.1rem]">
        {title}
      </h2>
      <p className="mt-1 max-w-2xl text-[1.02rem] leading-snug text-[#5e4a35]">{line}</p>
    </div>
  );
}
