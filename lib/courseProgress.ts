import { getDrivingLessonsForEmail } from './drivingLessons';

export const COURSE_TOTAL_HOURS = 30;

export async function getCourseHoursForEmail(email: string): Promise<number> {
  const lessons = await getDrivingLessonsForEmail(email);
  const now = Date.now();
  const totalHours = lessons.reduce((total, lesson) => {
    const durationMs = Date.parse(lesson.endsAt) - Date.parse(lesson.startsAt);
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      throw new Error(`Jazda ${lesson.id} ma nieprawidłową godzinę zakończenia.`);
    }

    if (Date.parse(lesson.endsAt) > now) return total;

    return total + durationMs / (60 * 60 * 1000);
  }, 0);

  return Math.min(totalHours, COURSE_TOTAL_HOURS);
}
