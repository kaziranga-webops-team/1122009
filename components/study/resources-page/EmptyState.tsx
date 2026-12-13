"use client";

import { FolderOpen } from "lucide-react";

export default function EmptyState({ title, body, onReset }: { title: string; body: string; onReset?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#1c130c]/20 px-6 py-16 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#ebd9b2] text-[#5e4a35]">
        <FolderOpen size={26} />
      </span>
      <h3 className="kz-serif mt-4 text-[1.5rem]">{title}</h3>
      <p className="kz-body mt-1.5 max-w-sm text-[#5e4a35]">{body}</p>
      {onReset && (
        <button type="button" onClick={onReset} className="kz-btn kz-btn--sm kz-btn--forest kz-focus mt-6">
          Show all subjects
        </button>
      )}
    </div>
  );
}
