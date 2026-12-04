import React from 'react';
import type { School } from '../types';
import type { Instructor } from '../lib/bookingService';

interface Props {
  school: School;
  instructors: Instructor[];
}

function initials(firstName: string, lastName: string): string {
  return `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase();
}

const SectionSzkola: React.FC<Props> = ({ school, instructors }) => {
  return (
    <section id="section-szkola" className="student-section-stack">
      <div className="owner-school-layout">
        <div className="student-start-col">
          <section className="owner-card">
            <div className="owner-card-heading">
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18" />
                  <path d="M5 21V7l8-4v18" />
                  <path d="M19 21V11l-6-4" />
                  <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01M16 14v.01M16 17v.01" />
                </svg>
              </div>
              <div>
                <h2>Dane Twojej szkoły jazdy</h2>
                <p>Informacje kontaktowe, lokalizacja biura oraz dane pojazdu szkoleniowego.</p>
              </div>
            </div>

            <div className="owner-school-details">
              {[
                ['Nazwa ośrodka', school.name],
                ['Adres', `${school.address}, ${school.city}`],
                ['Telefon do biura', school.phone],
                ['Adres e-mail', school.email],
                ['Strona internetowa', school.website],
                ['NIP', school.nip],
                ['Godziny otwarcia', school.openHours],
                ['Pojazd szkoleniowy', `${school.carModel || 'Toyota Yaris'} (identyczny jak na egzaminie WORD)`],
              ].map(([label, value]) => (
                <div className="owner-detail-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="owner-card">
            <div className="owner-card-heading">
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3 20v-1a6 6 0 0 1 12 0v1" />
                  <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14a5 5 0 0 1 3 4.6V20" />
                </svg>
              </div>
              <div>
                <h2>Zespół instruktorów</h2>
                <p>Instruktorzy prowadzący jazdy praktyczne w Twoim ośrodku.</p>
              </div>
            </div>

            <div className="owner-table-wrap">
              <table className="owner-table">
                <thead>
                  <tr>
                    <th>Instruktor</th>
                    <th>Telefon</th>
                    <th>Kategorie</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {instructors.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="owner-empty-cell">
                        Brak przypisanych instruktorów.
                      </td>
                    </tr>
                  ) : (
                    instructors.map((ins) => (
                      <tr key={ins.id}>
                        <td>
                          <div className="owner-person-cell">
                            <span className="owner-person-avatar">{initials(ins.imie, ins.nazwisko)}</span>
                            <strong>{ins.imie} {ins.nazwisko}</strong>
                          </div>
                        </td>
                        <td>{ins.telefon || '—'}</td>
                        <td><span className="owner-category-chip">Kat. B</span></td>
                        <td>
                          <span className="owner-status-pill owner-status-active">
                            <span />Aktywny
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="owner-card owner-school-summary">
          <span className="owner-summary-label">WIZYTÓWKA SZKOŁY</span>
          <div className="owner-school-monogram">DP</div>
          <h3>{school.name}</h3>
          <p>{school.address}<br />{school.city}</p>
          <div className="owner-summary-divider" />
          <div className="owner-summary-contact"><span>Telefon</span><strong>{school.phone}</strong></div>
          <div className="owner-summary-contact"><span>E-mail</span><strong>{school.email}</strong></div>
          <div className="owner-summary-contact"><span>Biuro</span><strong>{school.openHours}</strong></div>
        </aside>
      </div>
    </section>
  );
};

export default SectionSzkola;
