import React from 'react';
import { Shield, Crown, MapPin, UsersRound } from 'lucide-react';
import { Badge } from '@/components/portal/ui/Badge';

/** Role pill shared by the directory table and the change-role dialog. */
export const RoleBadge: React.FC<{ role: string }> = ({ role }) => {
  if (role === 'SUPER_ADMIN') {
    return (
      <Badge tone="accent" size="sm">
        <Crown className="w-3 h-3" aria-hidden />
        Super Admin
      </Badge>
    );
  }
  if (role === 'ADMIN') {
    return (
      <Badge tone="info" size="sm">
        <Shield className="w-3 h-3" aria-hidden />
        Admin
      </Badge>
    );
  }
  if (role === 'RC') {
    return (
      <Badge tone="brand" size="sm">
        <MapPin className="w-3 h-3" aria-hidden />
        Regional Coordinator
      </Badge>
    );
  }
  if (role === 'COMMUNITY_HEAD') {
    return (
      <Badge tone="brand" size="sm">
        <UsersRound className="w-3 h-3" aria-hidden />
        Community Head
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" size="sm">
      <Shield className="w-3 h-3" aria-hidden />
      Member
    </Badge>
  );
};
