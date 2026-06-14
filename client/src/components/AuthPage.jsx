import React, { useState } from 'react';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export default function AuthPage({ onAuthSuccess, onBackToSite }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
  });

  const handleFieldChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (isSignUp) {
        // Validation
        if (!form.name || !form.email || !form.password) {
          throw new Error('Name, Email, and Password are required.');
        }

        // Create user
        const userCredential = await createUserWithEmailAndPassword(auth, form.email, form.password);
        const user = userCredential.user;

        // Generate Initials Avatar
        const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(form.name)}`;

        // Update profile
        await updateProfile(user, {
          displayName: form.name,
          photoURL: avatarUrl,
        });

        // Save phone to localStorage
        if (form.phone) {
          localStorage.setItem(`user_phone_${user.email.toLowerCase()}`, form.phone);
        }

        // Save user details to Firestore if configured
        if (db) {
          try {
            await setDoc(doc(db, 'users', user.uid), {
              uid: user.uid,
              displayName: form.name,
              email: user.email,
              phone: form.phone || '',
              photoURL: avatarUrl,
              createdAt: serverTimestamp(),
            });
          } catch (dbErr) {
            console.warn('Could not write user profile to Firestore:', dbErr.message);
          }
        }
      } else {
        // Sign In
        if (!form.email || !form.password) {
          throw new Error('Email and Password are required.');
        }
        await signInWithEmailAndPassword(auth, form.email, form.password);
      }

      onAuthSuccess();
    } catch (err) {
      console.error('Auth error:', err);
      let friendlyMessage = err.message;
      if (err.code === 'auth/email-already-in-use') {
        friendlyMessage = 'This email is already registered. Please sign in instead.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        friendlyMessage = 'Invalid email or password.';
      } else if (err.code === 'auth/weak-password') {
        friendlyMessage = 'Password should be at least 6 characters.';
      } else if (err.code === 'auth/invalid-credential') {
        friendlyMessage = 'Incorrect credentials, please check email and password.';
      }
      setError(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError('Firebase/Google Login is not configured.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const userCredential = await signInWithPopup(auth, googleProvider);
      const user = userCredential.user;

      // Save user details to Firestore if configured
      if (db) {
        try {
          await setDoc(
            doc(db, 'users', user.uid),
            {
              uid: user.uid,
              displayName: user.displayName || 'Google User',
              email: user.email,
              photoURL: user.photoURL || '',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (dbErr) {
          console.warn('Could not sync Google user profile with Firestore:', dbErr.message);
        }
      }

      onAuthSuccess();
    } catch (err) {
      console.error('Google Sign In failed:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-root auth-page-wrapper section-padding">
      <div className="login-container">
        <div className="status-bar" />
        <div className="login-header">
          <div className="login-wordmark">DEV//CRAFT</div>
          <h2 className="login-title">{isSignUp ? 'Create Account' : 'Sign In'}</h2>
          <p className="login-subtitle">
            {isSignUp
              ? 'Join us to configure and request premium developer services.'
              : 'Sign in to access your dashboard and project scoping requests.'}
          </p>
        </div>

        {error && <div className="error-msg" style={{ marginBottom: '1.25rem' }}>{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          {isSignUp && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-name">Full Name *</label>
                <input
                  id="auth-name"
                  className="field-input"
                  type="text"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  required
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-phone">Phone Number (Optional)</label>
                <input
                  id="auth-phone"
                  className="field-input"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                />
              </div>
            </>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">Email Address *</label>
            <input
              id="auth-email"
              className="field-input"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="auth-password">Password *</label>
            <input
              id="auth-password"
              className="field-input"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => handleFieldChange('password', e.target.value)}
              required
            />
          </div>

          <button className="btn-login" type="submit" disabled={loading}>
            {loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>

          <div className="auth-separator">
            <span>or continue with</span>
          </div>

          <button
            type="button"
            className="btn-google"
            onClick={handleGoogleLogin}
            disabled={loading}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Google
          </button>
        </form>

        <div className="auth-toggle" style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem' }}>
          {isSignUp ? (
            <span>
              Already have an account?{' '}
              <button
                type="button"
                className="text-link-sharp"
                onClick={() => setIsSignUp(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-accent)', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
              >
                Sign In
              </button>
            </span>
          ) : (
            <span>
              Don't have an account?{' '}
              <button
                type="button"
                className="text-link-sharp"
                onClick={() => setIsSignUp(true)}
                style={{ background: 'none', border: 'none', color: 'var(--text-accent)', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
              >
                Create Account
              </button>
            </span>
          )}
        </div>

        <button
          onClick={onBackToSite}
          className="btn-sharp-outline"
          style={{ width: '100%', marginTop: '1.5rem' }}
          type="button"
        >
          Back to Website
        </button>
      </div>
    </section>
  );
}
