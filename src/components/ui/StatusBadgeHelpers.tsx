import React from 'react';
import type { StudentFinancialStatus } from '../../types/school';
import { Badge } from './Badge';
import type { BadgeVariant } from './Badge';

export const FinancialStatusBadge: React.FC<{ status: StudentFinancialStatus }> = ({
  status,
}) => {
  const map: Record<StudentFinancialStatus, BadgeVariant> = {
    Soldé: 'turquoise',
    Avance: 'sky',
    'À jour (partiel)': 'navy',
    'En retard': 'amber',
    Impayé: 'red',
  };
  return <Badge variant={map[status]}>{status}</Badge>;
};
