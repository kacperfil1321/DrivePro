import { supabase } from './supabase';
import type { AvailabilityEntry, AvailabilityRange } from '../types/availability';
import type { DrivingLesson } from '../types/drivingLesson';

type ApprovedAvailabilityRow = {
  id: number;
  data: string;
  godzina_od: string | null;
  godzina_do: string | null;
};

export async function getApprovedInstructorAvailability(
  instructorId: string,
): Promise<DrivingLesson[]> {
  const { data, error } = await supabase
    .from('dyspozycje_instruktorow')
    .select('id, data, godzina_od, godzina_do')
    .eq('id_instruktora', instructorId)
    .eq('status', 'zatwierdzona')
    .order('data', { ascending: true })
    .order('godzina_od', { ascending: true })
    .returns<ApprovedAvailabilityRow[]>();

  if (error) throw error;

  return data.map((entry) => {
    if (!entry.godzina_od || !entry.godzina_do) {
      throw new Error(`Zatwierdzona dyspozycja ${entry.id} nie ma pełnego zakresu godzin.`);
    }

    const date = entry.data.slice(0, 10);
    const startsAt = `${date}T${entry.godzina_od}`;
    const endsAt = `${date}T${entry.godzina_do}`;
    if (!Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(endsAt))) {
      throw new Error(`Zatwierdzona dyspozycja ${entry.id} ma nieprawidłową datę lub godzinę.`);
    }

    return {
      id: String(entry.id),
      startsAt,
      endsAt,
    };
  });
}

export async function getInstructorAvailability(
  instructorId: string,
): Promise<Record<string, AvailabilityRange>> {
  const { data, error } = await supabase
    .from('dyspozycje_instruktorow')
    .select('data, godzina_od, godzina_do')
    .eq('id_instruktora', instructorId);

  if (error) throw error;

  return Object.fromEntries((data ?? []).map((entry) => [
    String(entry.data),
    {
      from: String(entry.godzina_od).slice(0, 5),
      to: String(entry.godzina_do).slice(0, 5),
    },
  ]));
}

export async function saveInstructorAvailability(
  instructorId: string,
  entries: AvailabilityEntry[],
  savedDateKeys: string[],
): Promise<void> {
  const newEntries = entries.filter((entry) => !savedDateKeys.includes(entry.date));
  const updatedEntries = entries.filter((entry) => savedDateKeys.includes(entry.date));

  for (const entry of updatedEntries) {
    const { error } = await supabase
      .from('dyspozycje_instruktorow')
      .update({
        godzina_od: entry.from,
        godzina_do: entry.to,
        status: 'oczekuje',
      })
      .eq('id_instruktora', instructorId)
      .eq('data', entry.date);

    if (error) throw error;
  }

  if (newEntries.length === 0) return;

  const { error } = await supabase
    .from('dyspozycje_instruktorow')
    .insert(newEntries.map((entry) => ({
      id_instruktora: instructorId,
      data: entry.date,
      godzina_od: entry.from,
      godzina_do: entry.to,
      status: 'oczekuje',
    })));

  if (error) throw error;
}
