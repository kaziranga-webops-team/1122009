'use client';
export const dynamic = 'force-dynamic';

import { useParams } from 'next/navigation';
import { FormFill } from '@/components/forms/fill/FormFill';

/** A house form, to fill in: kaziranga…/f/<id>. Shared as a short link. */
export default function FormPage() {
  const { id } = useParams<{ id: string }>();
  return <FormFill formId={id} />;
}
