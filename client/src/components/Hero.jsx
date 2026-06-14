import React from 'react';

export default function Hero({ detectedLocation, currencyCode, onEstimateClick }) {
  return (
    <header className="section-padding" style={{ borderBottom: '2px solid var(--border-primary)', backgroundColor: '#fff' }}>
      <div className="container">
        <div style={{ maxWidth: '850px' }}>
          <div className="badge-sharp" style={{ marginBottom: '1.5rem', fontSize: '0.8rem' }}>
            Available for all kinds of projects
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', marginBottom: '1.5rem', lineHeight: 1.1 }}>
            WE BUILD ROBUST SOFTWARE & PRODUCTION-GRADE DOCUMENTATION.
          </h1>
          <p style={{ fontSize: 'clamp(1.1rem, 2vw, 1.35rem)', marginBottom: '2.5rem', maxWidth: '650px' }}>
            Custom software engineering, AI/ML server architectures, and academic or commercial technical documentations. Built to spec. Delivered on-time. Priced dynamically in your local currency.
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button onClick={onEstimateClick} className="btn-sharp" type="button">
              Estimate Project Cost
            </button>
            <a href="#services" className="btn-sharp-outline">
              View Services &amp; Tiers
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
