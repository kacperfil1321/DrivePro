import type { School } from '../types';
import { supabase } from './supabase';

interface SchoolRecord {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  nip: string;
  open_hours: string;
  car_model: string;
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Brak konfiguracji Supabase. Sprawdź zmienne VITE_SUPABASE_URL i VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

function toSchool(record: SchoolRecord): School {
  return {
    name: record.name,
    address: record.address,
    city: record.city,
    phone: record.phone,
    email: record.email,
    website: record.website,
    nip: record.nip,
    openHours: record.open_hours,
    carModel: record.car_model,
  };
}

export async function fetchSchool(): Promise<School | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('szkola')
    .select('id, name, address, city, phone, email, website, nip, open_hours, car_model')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw error;
  return data ? toSchool(data) : null;
}

export async function saveSchool(school: School): Promise<School> {
  const client = requireSupabase();
  const record = {
    id: 1,
    name: school.name.trim(),
    address: school.address.trim(),
    city: school.city.trim(),
    phone: school.phone.trim(),
    email: school.email.trim(),
    website: school.website.trim(),
    nip: school.nip.trim(),
    open_hours: school.openHours.trim(),
    car_model: school.carModel.trim(),
  };
  const { data, error } = await client
    .from('szkola')
    .upsert(record, { onConflict: 'id' })
    .select('id, name, address, city, phone, email, website, nip, open_hours, car_model')
    .single();

  if (error) throw error;
  return toSchool(data);
}
