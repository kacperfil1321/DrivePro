import { supabase } from './supabase';

export async function getKursantIdForEmail(email: string): Promise<number> {
  const { data: student, error } = await supabase
    .from('kursanci')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (error) throw error;
  if (!student) {
    throw new Error('Nie znaleziono profilu kursanta dla zalogowanego adresu e-mail.');
  }

  return student.id;
}
