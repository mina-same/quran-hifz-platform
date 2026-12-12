import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api';

type Named = { _id: string; deletedAt: string };

export type Drafts = {
  tracks: (Named & { title: string; masjid?: { name: string } | null })[];
  masajid: (Named & { name: string; location?: string; gender?: 'male' | 'female' })[];
  students: (Named & { name: string; track?: { title: string } | null })[];
  teachers: (Named & { name: string })[];
  parents: (Named & { name: string; email?: string })[];
  supervisors: (Named & { name: string; email?: string })[];
};

/** Admin draft center (web parity): everything deleted from the app. View only. */
export function useDrafts() {
  return useQuery({
    queryKey: ['admin-drafts'],
    queryFn: () => get<{ success: boolean; data: Drafts }>('/admin/drafts').then((r) => r.data),
  });
}
