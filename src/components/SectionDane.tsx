import React, { useState } from 'react';
import type { Student, Document } from '../types';

interface Props {
  student: Student;
  documents: Document[];
  upcomingCount?: number;
  examsCount?: number;
}

const SectionDane: React.FC<Props> = ({
  student,
  documents: _docs,
  upcomingCount = 0,
  examsCount = 0,
}) => {
  const [peselVisible, setPeselVisible] = useState(false);

  return (
    <section id="section-dane" className="student-section-stack">
      <div className="dane-grid">
        {/* Profile card */}
        <div className="owner-card profile-card">
          <div className="profile-avatar-big">
            {student.firstName[0]}{student.lastName[0]}
          </div>
          <div>
            <h2 className="profile-name">{student.firstName} {student.lastName}</h2>
            <p className="profile-meta">Kursant · Kategoria {student.category}</p>
            <div className="profile-tags">
              <span className="tag tag-blue">Aktywny kurs</span>
              <span className="tag tag-green">Kat. {student.category}</span>
            </div>
          </div>
        </div>

        {/* Contact info */}
        <div className="owner-card info-card">
          <div className="owner-card-heading" style={{ marginBottom: 12 }}>
            <div className="owner-heading-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
              </svg>
            </div>
            <div>
              <h2>Informacje kontaktowe</h2>
              <p>Dane przypisane do Twojego profilu kursanta.</p>
            </div>
          </div>

          <div className="owner-school-details">
            <div className="owner-detail-row">
              <span>E-mail</span>
              <strong>{student.email}</strong>
            </div>
            <div className="owner-detail-row">
              <span>Telefon</span>
              <strong>{student.phone}</strong>
            </div>
            <div className="owner-detail-row">
              <span>Numer PKK</span>
              <strong>{student.pkk || 'Nie przypisano'}</strong>
            </div>
            <div className="owner-detail-row">
              <span>PESEL</span>
              <strong>
                {peselVisible ? student.pesel : '•'.repeat(11)}
                <button type="button" className="reveal-btn" onClick={() => setPeselVisible((v) => !v)}>
                  {peselVisible ? 'Ukryj' : 'Pokaż'}
                </button>
              </strong>
            </div>
            <div className="owner-detail-row">
              <span>Data ur.</span>
              <strong>{student.birthDate}</strong>
            </div>
            <div className="owner-detail-row">
              <span>Szkoła</span>
              <strong>{student.schoolName}</strong>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="owner-card stats-card">
          <div className="owner-card-heading" style={{ marginBottom: 12 }}>
            <div className="owner-heading-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div>
              <h2>Statystyki kursu</h2>
              <p>Bieżące podsumowanie godzin oraz terminów.</p>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-val">{student.hoursCompleted}</span>
              <span className="stat-label">Godzin odbyto</span>
            </div>
            <div className="stat-item">
              <span className="stat-val">{Math.max(0, student.hoursTotal - student.hoursCompleted)}</span>
              <span className="stat-label">Godzin pozostało</span>
            </div>
            <div className="stat-item">
              <span className="stat-val">{upcomingCount}</span>
              <span className="stat-label">Nadchodzące jazdy</span>
            </div>
            <div className="stat-item">
              <span className="stat-val">{examsCount}</span>
              <span className="stat-label">Własne terminy</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SectionDane;
