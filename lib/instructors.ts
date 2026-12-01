import { supabase } from './supabase';
import type { Instructor } from '../types/instructor';

type InstructorRow = {
  id: number;
  imie: string;
  nazwisko: string;
  telefon: string | null;
  email: string | null;
};

type InstructorAuthRow = InstructorRow & {
  user_id: string | null;
};

function mapInstructor(instructor: InstructorRow): Instructor {
  return {
    id: String(instructor.id),
    imie: instructor.imie,
    nazwisko: instructor.nazwisko,
    telefon: instructor.telefon,
    email: instructor.email,
  };
}

export async function getInstructors(): Promise<Instructor[]> {
  const { data, error } = await supabase
    .from('instruktorzy')
    .select('id, imie, nazwisko, telefon, email')
    .order('nazwisko', { ascending: true })
    .order('imie', { ascending: true })
    .returns<InstructorRow[]>();

  if (error) throw error;

  return data.map(mapInstructor);
}

export async function getInstructorForAuthUser(userId: string): Promise<Instructor | null> {
  const { data, error } = await supabase
    .from('instruktorzy')
    .select('id, imie, nazwisko, telefon, email, user_id')
    .eq('user_id', userId)
    .returns<InstructorAuthRow>()
    .maybeSingle();

  if (error) throw error;

  return data ? mapInstructor(data) : null;
}
