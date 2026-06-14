import React, { useEffect, useRef, useState } from 'react';

const currencies = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: 'Rs.' },
  { code: 'EUR', name: 'Euro', symbol: 'EUR' },
  { code: 'GBP', name: 'British Pound', symbol: 'GBP' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: 'JPY' },
];

export default function Navbar({
  currency,
  setCurrency,
  isAutoDetected,
  onAdminClick,
  user,
  isAdmin,
  onLogout,
  authLoading,
  onGetServiceClick,
  onLoginClick,
  onHomeClick,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedCurrencyObj = currencies.find((item) => item.code === currency) || currencies[0];

  return (
    <nav className="site-nav">
      <div className="container nav-container">
        <button
          onClick={onHomeClick}
          className="brand-mark-btn"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, font: 'inherit' }}
        >
          <span className="brand-mark">DEV//CRAFT</span>
        </button>

        <div className="nav-items" style={{ alignItems: 'center' }}>
          <button
            onClick={() => {
              onHomeClick();
              setTimeout(() => {
                const sec = document.getElementById('services');
                if (sec) sec.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }}
            className="nav-link nav-btn-link"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Services
          </button>

          <button
            type="button"
            className="btn-sharp nav-get-service-btn"
            onClick={onGetServiceClick}
            style={{ fontWeight: 700, letterSpacing: '0.5px' }}
          >
            Get Service
          </button>

          {/* Auth area */}
          {!authLoading && (
            <>
              {user ? (
                <div className="nav-auth-user" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {user.photoURL && (
                    <img
                      src={user.photoURL}
                      alt="avatar"
                      className="nav-avatar"
                      referrerPolicy="no-referrer"
                      style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  )}
                  <span className="nav-user-name" style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {user.displayName?.split(' ')[0] || 'User'}
                  </span>
                  {isAdmin && (
                    <button type="button" className="btn-sharp nav-admin-btn" onClick={onAdminClick}>
                      Admin Panel
                    </button>
                  )}
                  <button type="button" className="nav-link nav-button-link nav-logout-btn" onClick={onLogout}>
                    Logout
                  </button>
                </div>
              ) : (
                <button type="button" className="btn-sharp-outline nav-signin-btn" onClick={onLoginClick}>
                  Sign In
                </button>
              )}
            </>
          )}

          {/* Currency Switcher */}
          <div ref={dropdownRef} className="currency-switcher">
            <span className="currency-label">
              Currency {isAutoDetected && <span>(Auto)</span>}:
            </span>
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="btn-sharp"
                style={{ padding: '0.35rem 1rem', fontSize: '0.85rem', height: '34px', minWidth: '92px' }}
                type="button"
              >
                {selectedCurrencyObj.symbol} {selectedCurrencyObj.code}
                <span style={{ fontSize: '0.7rem', transform: isOpen ? 'rotate(180deg)' : 'none', marginLeft: '0.25rem' }}>▼</span>
              </button>

              {isOpen && (
                <ul className="currency-menu">
                  {currencies.map((curr) => (
                    <li key={curr.code}>
                      <button
                        onClick={() => {
                          setCurrency(curr.code);
                          setIsOpen(false);
                        }}
                        className="dropdown-item-btn"
                        type="button"
                      >
                        <span>{curr.name}</span>
                        <span>{curr.symbol} {curr.code}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
