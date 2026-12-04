import type { Student, Drive, Document, Termin } from './types';

export const MOCK_STUDENT: Student = {
  firstName: 'Jan',
  lastName: 'Kowalski',
  email: 'jan.kowalski@email.com',
  phone: '+48 123 456 789',
  pesel: '98031512345',
  birthDate: '15 marca 1998',
  category: 'B',
  hoursCompleted: 0,
  hoursTotal: 30,
  courseProgress: 0,
  schoolName: '',
};

export const MOCK_DRIVES: Drive[] = [];

export const MOCK_DOCUMENTS: Document[] = [
  { id: 'doc1', name: 'Dowód osobisty',        status: 'verified' },
  { id: 'doc2', name: 'Badanie lekarskie',     status: 'verified' },
  { id: 'doc3', name: 'Potwierdzenie wpłaty',  status: 'pending'  },
];

export const MOCK_TERMINY: Termin[] = [];
