import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Services from './components/Services';
import AuthPage from './components/AuthPage';
import GetServiceForm from './components/GetServiceForm';
import Footer from './components/Footer';
import AdminPanel from './components/AdminPanel';
import { trackReferralVisit, checkAdminStatus } from './services/data';
import { detectUserCurrency, fetchExchangeRates, convertPrice, formatPrice } from './utils/currency';
import { auth, isFirebaseConfigured } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function App() {
  const [currency, setCurrency] = useState('USD');
  const [rates, setRates] = useState({ USD: 1.0 });
  const [isAutoDetected, setIsAutoDetected] = useState(false);
  const [currentView, setCurrentView] = useState('site'); // 'site', 'auth', 'get-service', 'admin'
  const [referralCode, setReferralCode] = useState('');

  // Routing Redirection Target
  const [authRedirectTarget, setAuthRedirectTarget] = useState('site');

  // Auth States
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Load rates and detect location/currency
  useEffect(() => {
    async function initCurrency() {
      const loadedRates = await fetchExchangeRates();
      if (loadedRates) {
        setRates(loadedRates);
      }

      const detectedCurr = await detectUserCurrency();
      if (detectedCurr && detectedCurr !== 'USD') {
        setCurrency(detectedCurr);
        setIsAutoDetected(true);
      }
    }
    initCurrency();
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.email) {
        // 1. Check root admin hash
        const hash = await sha256(currentUser.email.toLowerCase());
        const isRootAdmin = hash === '9de7c6f74278613debd72673db80f6d8d69bb7c0aae71746745d75fc5e264083';
        
        let isUserAdmin = isRootAdmin;
        
        // 2. Fallback check dynamic admins list
        if (!isUserAdmin) {
          try {
            const checkRes = await checkAdminStatus(currentUser.email);
            isUserAdmin = checkRes.isAdmin;
          } catch (e) {
            console.warn('Could not verify dynamic admin status:', e.message);
          }
        }

        setIsAdmin(isUserAdmin);
        
        // Auto-redirect if they are logging in on the auth screen
        if (currentView === 'auth') {
          if (isUserAdmin) {
            setCurrentView('admin');
          } else {
            setCurrentView(authRedirectTarget);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [currentView]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryReferral = params.get('ref') || params.get('referral');
    const pathReferral = window.location.pathname.split('/').filter(Boolean)[0];
    const urlReferral = (queryReferral || pathReferral || '').trim();

    const cleanUrlReferral = urlReferral && !['admin', 'auth', 'get-service'].includes(urlReferral.toLowerCase()) ? urlReferral : '';

    if (cleanUrlReferral) {
      const normalized = cleanUrlReferral.toUpperCase();
      setReferralCode(normalized);
      localStorage.setItem('detected_referral_code', normalized);
      trackReferralVisit(normalized).catch((error) => {
        console.warn('Referral visit tracking failed:', error.message);
      });
    } else {
      const stored = localStorage.getItem('detected_referral_code');
      if (stored) {
        setReferralCode(stored);
      }
    }
  }, []);

  // Set configuration from services card click
  const handleSelectTierFromCard = (category, tier) => {
    // If user is not logged in, redirect to auth, then get-service
    if (!user) {
      setAuthRedirectTarget('get-service');
      setCurrentView('auth');
    } else {
      // In the new GetServiceForm, we will mount it and configure it.
      // We can pass selection parameters or let them do it inside GetServiceForm.
      setCurrentView('get-service');
    }
  };

  // User manually overrides detected currency
  const handleSetCurrency = (newCurrency) => {
    setCurrency(newCurrency);
    setIsAutoDetected(false);
  };

  const handleGetServiceClick = () => {
    if (!user) {
      setAuthRedirectTarget('get-service');
      setCurrentView('auth');
    } else {
      setCurrentView('get-service');
    }
  };

  const handleLoginClick = () => {
    setAuthRedirectTarget('site');
    setCurrentView('auth');
  };

  const handleAuthSuccess = () => {
    if (isAdmin) {
      setCurrentView('admin');
    } else {
      setCurrentView(authRedirectTarget);
    }
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setUser(null);
    setIsAdmin(false);
    setCurrentView('site');
  };

  // Render view based on state
  const renderCurrentView = () => {
    switch (currentView) {
      case 'admin':
        return <AdminPanel onClose={() => setCurrentView('site')} user={user} onLogout={handleLogout} />;
      case 'auth':
        return <AuthPage onAuthSuccess={handleAuthSuccess} onBackToSite={() => setCurrentView('site')} />;
      case 'get-service':
        return (
          <>
            <Navbar 
              currency={currency} 
              setCurrency={handleSetCurrency} 
              isAutoDetected={isAutoDetected} 
              onAdminClick={() => setCurrentView('admin')}
              user={user}
              isAdmin={isAdmin}
              onLogout={handleLogout}
              authLoading={authLoading}
              onGetServiceClick={handleGetServiceClick}
              onLoginClick={handleLoginClick}
              onHomeClick={() => setCurrentView('site')}
            />
            <GetServiceForm
              user={user}
              currency={currency}
              rates={rates}
              convertPrice={convertPrice}
              formatPrice={formatPrice}
              referralCode={referralCode}
              onBackToSite={() => setCurrentView('site')}
            />
            <Footer />
          </>
        );
      case 'site':
      default:
        return (
          <>
            <Navbar 
              currency={currency} 
              setCurrency={handleSetCurrency} 
              isAutoDetected={isAutoDetected} 
              onAdminClick={() => setCurrentView('admin')}
              user={user}
              isAdmin={isAdmin}
              onLogout={handleLogout}
              authLoading={authLoading}
              onGetServiceClick={handleGetServiceClick}
              onLoginClick={handleLoginClick}
              onHomeClick={() => setCurrentView('site')}
            />
            <Hero 
              currencyCode={currency}
              onEstimateClick={handleGetServiceClick}
            />
            <Services 
              currency={currency}
              rates={rates}
              convertPrice={convertPrice}
              formatPrice={formatPrice}
              onSelectTier={handleSelectTierFromCard}
            />
            <Footer />
          </>
        );
    }
  };

  return <>{renderCurrentView()}</>;
}
