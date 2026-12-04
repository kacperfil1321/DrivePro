import React from 'react';
import type { Document } from '../types';

interface Props {
  documents: Document[];
  onAddDocument: () => void;
}

const DOC_DESCRIPTIONS: Record<string, string> = {
  'Dowód osobisty': 'Dokument potwierdzający tożsamość wymagany podczas kursu i egzaminów.',
  'Badanie lekarskie': 'Orzeczenie lekarskie o braku przeciwwskazań zdrowotnych do kierowania pojazdami.',
  'Potwierdzenie wpłaty': 'Potwierdzenie opłacenia szkolenia lub kolejnej raty za kurs.',
};

const DocIconColor: Record<Document['status'], string> = {
  verified: 'doc-icon-green',
  pending: 'doc-icon-orange',
  missing: 'doc-icon-gray',
};

const FileIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const SectionDokumenty: React.FC<Props> = ({ documents, onAddDocument }) => {
  const verifiedCount = documents.filter((d) => d.status === 'verified').length;
  const pendingCount = documents.filter((d) => d.status === 'pending').length;
  const missingCount = documents.filter((d) => d.status === 'missing').length;

  return (
    <section id="section-dokumenty" className="student-section-stack">
      {/* Pasek podsumowania */}
      <div className="owner-stat-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="owner-stat-card">
          <span className="owner-stat-icon blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Zweryfikowane</small>
            <strong>{verifiedCount} <em>dokumenty</em></strong>
          </span>
        </div>

        <div className="owner-stat-card">
          <span className="owner-stat-icon orange">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Oczekujące na weryfikację</small>
            <strong>{pendingCount} <em>w trakcie</em></strong>
          </span>
        </div>

        <div className="owner-stat-card">
          <span className="owner-stat-icon violet">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Brakujące</small>
            <strong>{missingCount} <em>do uzupełnienia</em></strong>
          </span>
        </div>
      </div>

      {/* Główna karta listy dokumentów */}
      <section className="owner-card">
        <div className="owner-card-heading">
          <div className="owner-heading-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div>
            <h2>Lista wymaganych dokumentów</h2>
            <p>Komplet dokumentów potrzebnych do realizacji kursu i przystąpienia do egzaminu.</p>
          </div>
          <button
            type="button"
            className="owner-primary-button"
            id="uploadDocBtn"
            onClick={onAddDocument}
            style={{ marginLeft: 'auto' }}
          >
            + Dodaj dokument
          </button>
        </div>

        <div className="student-docs-list">
          {documents.map((doc) => (
            <div className="student-doc-row" key={doc.id}>
              <div className={`doc-icon ${DocIconColor[doc.status]}`}>
                <FileIcon />
              </div>
              <div className="student-doc-copy">
                <strong>{doc.name}</strong>
                <small>{DOC_DESCRIPTIONS[doc.name] || 'Dokument przypisany do teczki kursanta.'}</small>
              </div>
              <span
                className={`owner-status-pill ${
                  doc.status === 'verified'
                    ? 'owner-status-active'
                    : doc.status === 'pending'
                    ? 'owner-status-pending'
                    : ''
                }`}
                style={doc.status === 'missing' ? { background: 'var(--gray-100)', color: 'var(--gray-600)' } : undefined}
              >
                <span />
                {doc.status === 'verified' && 'Zweryfikowany'}
                {doc.status === 'pending' && 'Oczekuje na weryfikację'}
                {doc.status === 'missing' && 'Brak dokumentu'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
};

export default SectionDokumenty;
