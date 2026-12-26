'use client';

import React, { useDeferredValue, useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { FormDoc } from '@/lib/forms/types';
import { formColour } from '@/lib/forms/colours';
import { isLayout } from '@/lib/forms/logic';
import { FormButtonLink } from '@/components/forms/ui/FormButton';
import { PageFlow } from '@/components/forms/fill/PageFlow';
import { IntroScreen } from '@/components/forms/fill/Screens';
import { StepQuestion } from '@/components/forms/fill/StepQuestion';

const nothing = () => {};
const NONE = {};
const NO_IDS = new Set<string>();

/**
 * The form as people will see it, small and always current, beside the
 * questions on a laptop. It is the real fill page drawn at half size, so it
 * can never differ from it; it follows the question being edited.
 */
export const FormPreview: React.FC<{ form: FormDoc; openId: string | null }> = ({ form: now, openId }) => {
  // A long form redraws after the typing, never during it.
  const form = useDeferredValue(now);
  const box = useRef<HTMLDivElement>(null);
  const steps = form.settings.layout === 'steps';
  const open = form.fields.find((f) => f.id === openId);
  const there = Boolean(open); // a question just added is drawn a moment later

  useEffect(() => {
    const el = box.current;
    if (!el || steps) return;
    const q = openId ? el.querySelector(`#q-${CSS.escape(openId)}`) : null;
    const top = q ? q.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 40 : 0;
    el.scrollTo({ top, behavior: 'smooth' });
  }, [openId, there, steps]);

  return (
    <aside className="sticky top-20 hidden space-y-3 lg:block" aria-label="Preview">
      <div ref={box} data-form-colour={formColour(form.settings.colour)} className="h-[min(34rem,calc(100dvh-12rem))] overflow-y-auto overflow-x-hidden no-scrollbar rounded-[16px] border border-hairline-strong bg-surface text-ink transition-colors duration-300">
        <div inert className="w-[40rem] px-8 pb-10 pt-4 [zoom:0.52]">
          {!steps ? (
            <PageFlow form={form} answers={NONE} prefilled={NO_IDS} onChange={nothing} onSubmit={nothing} onClear={nothing} sending={false} serverProblems={NONE} onProgress={nothing} who={null} everything />
          ) : (
            <div className="flex min-h-[52rem] flex-col justify-center space-y-6">
              {open ? (
                <StepQuestion field={open} number={form.fields.slice(0, form.fields.indexOf(open) + 1).filter((f) => !isLayout(f.type)).length} value={undefined} problem={null} prefilled={false} active={false} onChange={nothing} />
              ) : (
                <IntroScreen form={form} needsSignIn={false} restored={false} onStart={nothing} preview />
              )}
            </div>
          )}
        </div>
      </div>
      <FormButtonLink href={`/f/${form.id}`} external variant="outline" size="md" icon={ExternalLink} className="w-full">
        Try the whole form
      </FormButtonLink>
    </aside>
  );
};
