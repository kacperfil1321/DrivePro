import React, { useState } from 'react';

interface InfoTile {
  key: string;
  iconColor: 'blue' | 'orange' | 'cyan' | 'violet';
  title: string;
  summary: string;
  details: string[];
  icon: React.ReactNode;
}

const INFO_TILES: InfoTile[] = [
  {
    key: 'regulamin',
    iconColor: 'blue',
    title: 'Regulamin kursu',
    summary: 'Zasady uczestnictwa w szkoleniu, bezpieczeństwo i obowiązki kursanta podczas jazd.',
    details: [
      'Na każdą jazdę zabierz ważny dokument tożsamości (dowód osobisty lub paszport).',
      'Kursant powinien zgłosić się w wyznaczonym miejscu minimum 5 minut przed rozpoczęciem lekcji.',
      'W samochodzie obowiązuje zakaz używania telefonu oraz całkowity zakaz spożywania posiłków.',
    ],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    key: 'odwolania',
    iconColor: 'orange',
    title: 'Odwoływanie jazd',
    summary: 'Jazdę można bezpłatnie przełożyć najpóźniej 24 godziny przed umówionym terminem.',
    details: [
      'Odwołanie lub zmiana terminu następuje po bezpośrednim kontakcie z instruktorem lub biurem szkoły.',
      'Nieobecność bez uprzedzenia w wymaganym czasie 24h może wiązać się z zaliczeniem lekcji jako wykorzystanej.',
      'W sytuacjach losowych skontaktuj się telefonicznie z biurem szkoły tak szybko, jak to możliwe.',
    ],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
  },
  {
    key: 'egzamin',
    iconColor: 'cyan',
    title: 'Wymogi egzaminacyjne',
    summary: 'Warunki dopuszczenia do egzaminu wewnętrznego oraz zapisu w WORD.',
    details: [
      'Ukończenie minimum 30 godzin szkolenia praktycznego kategorii B.',
      'Pozytywne zaliczenie egzaminu wewnętrznego teoretycznego oraz praktycznego w ośrodku.',
      'Posiadanie ważnego numeru PKK i kompletu zweryfikowanych dokumentów w teczce kursanta.',
    ],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ),
  },
  {
    key: 'platnosci',
    iconColor: 'violet',
    title: 'Płatności i raty',
    summary: 'Wszystkie płatności za kurs realizowane są z góry lub w wygodnych ratach 0%.',
    details: [
      'Opłaty można uregulować przelewem na konto szkoły lub bezpośrednio w biurze ośrodka.',
      'Przy płatności ratalnej kolejne jazdy są odblokowywane zgodnie z harmonogramem wpłat.',
      'Dodatkowe jazdy doszkalające rozliczane są według aktualnego cennika szkoły.',
    ],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    ),
  },
];

const SectionInfo: React.FC = () => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  return (
    <section id="section-info" className="student-section-stack">
      <div className="student-info-grid">
        {INFO_TILES.map((tile) => {
          const isOpen = expandedKey === tile.key;
          return (
            <article className="owner-card student-info-card" key={tile.key}>
              <div className="student-info-head">
                <span className={`owner-stat-icon ${tile.iconColor}`}>{tile.icon}</span>
                <div>
                  <h3>{tile.title}</h3>
                  <p>{tile.summary}</p>
                </div>
              </div>

              {isOpen && (
                <ul className="student-info-details">
                  {tile.details.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                className="owner-secondary-button student-info-toggle"
                onClick={() => setExpandedKey(isOpen ? null : tile.key)}
              >
                {isOpen ? 'Zwiń szczegóły' : 'Czytaj więcej'}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default SectionInfo;
