import { supabase } from './supabase';

export interface NotificationItem {
  id: number;
  recipient_role: 'student' | 'instructor' | 'admin';
  type: string;
  title: string;
  message: string;
  reference_id: string | null;
  read_at: string | null;
  created_at: string;
}

export async function createNotification(params: {
  recipientUserId: string;
  recipientRole: NotificationItem['recipient_role'];
  type: string;
  title: string;
  message: string;
  referenceId?: string | number;
}) {
  if (!supabase) return;
  await supabase.from('powiadomienia').insert({
    recipient_user_id: params.recipientUserId,
    recipient_role: params.recipientRole,
    type: params.type,
    title: params.title,
    message: params.message,
    reference_id: params.referenceId === undefined ? null : String(params.referenceId),
  });
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  if (!supabase) return [];
  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('powiadomienia')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) throw error;
  return (data || []) as NotificationItem[];
}

export async function markNotificationsRead(ids?: number[]) {
  if (!supabase) return;
  let query = supabase
    .from('powiadomienia')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);

  if (ids?.length) query = query.in('id', ids);
  await query;
}
