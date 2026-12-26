'use client';

import { currentProgramme } from '@/lib/portal/programmes';
import { useEffect, useMemo, useState } from 'react';
import type { UserProfile } from '@/types/portal';

/** The editable details (phone, level, programme), kept in step with the saved profile. */
export function useProfileDetails(user: UserProfile | null) {
  const [phone, setPhone] = useState(user?.phone || '');
  const [level, setLevel] = useState(user?.level || '');
  const [programme, setProgramme] = useState(currentProgramme(user?.programme));

  // Follow the saved profile when it changes elsewhere.
  useEffect(() => {
    if (!user) return;
    setPhone(user.phone || '');
    setLevel(user.level || '');
    setProgramme(currentProgramme(user.programme));
  }, [user?.phone, user?.level, user?.programme]); // eslint-disable-line react-hooks/exhaustive-deps

  const filled = useMemo(
    () => [phone.trim().length >= 10, Boolean(level), Boolean(programme)].filter(Boolean).length,
    [phone, level, programme]
  );

  return { phone, setPhone, level, setLevel, programme, setProgramme, filled };
}
