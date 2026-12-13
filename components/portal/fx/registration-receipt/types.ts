export interface RegistrationReceiptProps {
  open: boolean;
  event: { name: string; date: string; venue: string; category?: string };
  member: { name: string; email: string; region?: string };
  team?: { name: string; members: string[] };
  registrationId: string;
  onDone: () => void;
}

export type Phase = 'printing' | 'stamping' | 'ready' | 'torn' | 'done';
