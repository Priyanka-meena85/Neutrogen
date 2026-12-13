'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/client/api';

/* Shared admin-session hook for standalone admin workspaces (Content Studio, CRM Dashboard).
   Auth is the same HttpOnly-cookie session as the main /admin dashboard — logging in on
   one workspace keeps the others signed in. */
export function useAdminSession(allowedRoles) {
  const [admin, setAdmin] = useState(null);
  const [paymentSandboxActive, setPaymentSandboxActive] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [mfaChallengeToken, setMfaChallengeToken] = useState('');
  const [mfaLoginCode, setMfaLoginCode] = useState('');

  const checkSession = useCallback(async () => {
    try {
      const res = await apiRequest('/api/admin/session');
      setAdmin(res?.authenticated ? res.admin : null);
      setPaymentSandboxActive(Boolean(res?.paymentSandboxActive));
    } catch {
      setAdmin(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await apiRequest('/api/admin/login', { method: 'POST', body: loginForm });
      if (res.mfaRequired && res.mfaChallengeToken) {
        setMfaChallengeToken(res.mfaChallengeToken);
        return;
      }
      setAdmin(res.admin);
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleMfaLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await apiRequest('/api/admin/login/mfa', {
        method: 'POST',
        body: { mfaChallengeToken, code: mfaLoginCode },
      });
      setMfaChallengeToken('');
      setMfaLoginCode('');
      setAdmin(res.admin);
    } catch (err) {
      setLoginError(err.message || 'Invalid 6-digit MFA code');
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = async () => {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setAdmin(null);
  };

  const role = admin ? (admin.role === 'admin' ? 'super_admin' : admin.role) : '';
  const authorized = Boolean(admin) && (!allowedRoles || role === 'super_admin' || allowedRoles.includes(role));

  return {
    admin,
    paymentSandboxActive,
    role,
    authorized,
    checkingAuth,
    loginForm,
    setLoginForm,
    loginError,
    loggingIn,
    mfaChallengeToken,
    mfaLoginCode,
    setMfaLoginCode,
    handleLogin,
    handleMfaLogin,
    logout,
  };
}
