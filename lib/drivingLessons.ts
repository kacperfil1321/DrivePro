import { supabase } from './supabase';
import { getKursantIdForEmail } from './kursant';
import type { DrivingLesson } from '../types/drivingLesson';

type DrivingLessonRow = {
  id: number;
  data: string;
  godzina_do: string | null;
};

function mapDrivingLessons(rows: DrivingLessonRow[]): DrivingLesson[] {
  return rows.map((lesson) => {
    if (!lesson.godzina_do) {
      throw new Error(`Jazda ${lesson.id} nie ma ustawionej godziny zakończenia.`);
    }

    const date = lesson.data.slice(0, 10);
    const startsAt = lesson.data.replace(' ', 'T');
    const endsAt = `${date}T${lesson.godzina_do}`;

    if (!Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(endsAt))) {
      throw new Error(`Jazda ${lesson.id} ma nieprawidłową datę lub godzinę.`);
    }

    return {
      id: String(lesson.id),
      startsAt,
      endsAt,
    };
  });
}

export async function getDrivingLessonsForEmail(email: string): Promise<DrivingLesson[]> {
  const studentId = await getKursantIdForEmail(email);
  const { data, error } = await supabase
    .from('jazdy')
    .select('id, data, godzina_do')
    .eq('id_kursanta', studentId)
    .order('data', { ascending: true })
    .returns<DrivingLessonRow[]>();

  if (error) throw error;

  return mapDrivingLessons(data);
}
