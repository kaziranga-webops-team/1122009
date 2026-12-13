'use client';
export const dynamic = 'force-dynamic';

import { useParams } from 'next/navigation';
import { FormBuilder } from '@/components/forms/builder/FormBuilder';

export default function AdminFormPage() {
  const { id } = useParams<{ id: string }>();
  return <FormBuilder formId={id} />;
}
