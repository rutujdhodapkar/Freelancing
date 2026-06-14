import React from 'react';

export default function Footer() {
  return (
    <footer style={{
      borderTop: '2px solid var(--border-primary)',
      padding: '4rem 0',
      backgroundColor: 'var(--bg-primary)'
    }}>
      <div className="container">
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '3rem',
          marginBottom: '3rem'
        }}>
          <div>
            <h3 style={{ fontSize: '1.5rem', fontFamily: 'Space Grotesk', marginBottom: '1rem' }}>DEV//CRAFT</h3>
            <p style={{ maxWidth: '300px', fontSize: '0.9rem' }}>
              High-performance software systems, custom artificial intelligence server pipelines, and elite engineering project documentations.
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '4rem', flexWrap: 'wrap' }}>
            <div>
              <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', fontFamily: 'Space Grotesk', marginBottom: '1rem' }}>Services</h4>
              <ul style={{ listStyle: 'none', padding: 0, fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <li><a href="#services" style={{ color: 'var(--text-secondary)' }}>Software Development</a></li>
                <li><a href="#services" style={{ color: 'var(--text-secondary)' }}>Academic Documentation</a></li>
                <li><a href="#services" style={{ color: 'var(--text-secondary)' }}>AI/ML Server Architectures</a></li>
                <li><a href="#services" style={{ color: 'var(--text-secondary)' }}>Diploma / Engineering Projects</a></li>
              </ul>
            </div>
            
            <div>
              <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', fontFamily: 'Space Grotesk', marginBottom: '1rem' }}>Offices</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Digital Platform - Remote</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Inquiries: inquiry@devcraft.io</p>
            </div>
          </div>
        </div>

        <div style={{
          borderTop: '2px solid var(--border-secondary)',
          paddingTop: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)'
        }}>
          <div>
            &copy; {new Date().getFullYear()} DEV//CRAFT. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <span>NO ROUNDED CORNERS</span>
            <span>WHITE BG BLACK BUTTONS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
