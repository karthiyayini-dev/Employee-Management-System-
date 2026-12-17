import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { normalizeRole, useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/ToastContext';

function AuthBrandPanel() {
  return (
    <div className="auth-brand-panel">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="brand-badge">E</span>
        <span style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>Empaxis</span>
      </div>

      <div className="auth-brand-content">
        <svg
          width="320"
          height="148"
          viewBox="0 0 320 148"
          fill="none"
          aria-hidden="true"
          style={{ marginBottom: 24, display: 'block' }}
        >
          <rect x="0.5" y="0.5" width="319" height="147" rx="10" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" />
          {/* Org Chart Hierarchy */}
          <line x1="112" y1="36" x2="112" y2="62" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1="50" y1="62" x2="174" y2="62" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1="50" y1="62" x2="50" y2="78" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1="112" y1="62" x2="112" y2="78" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1="174" y1="62" x2="174" y2="78" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <rect x="74" y="20" width="76" height="18" rx="4" fill="#2563EB" />
          <rect x="24" y="78" width="52" height="16" rx="4" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.2)" />
          <rect x="86" y="78" width="52" height="16" rx="4" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.2)" />
          <rect x="148" y="78" width="52" height="16" rx="4" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.2)" />
          {/* Mini Payroll Bars */}
          <line x1="216" y1="22" x2="216" y2="126" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <rect x="230" y="30" width="72" height="8" rx="4" fill="rgba(255,255,255,0.12)" />
          <rect x="230" y="30" width="56" height="8" rx="4" fill="#2563EB" />
          <rect x="230" y="50" width="72" height="8" rx="4" fill="rgba(255,255,255,0.12)" />
          <rect x="230" y="50" width="42" height="8" rx="4" fill="#60A5FA" />
          <rect x="230" y="70" width="72" height="8" rx="4" fill="rgba(255,255,255,0.12)" />
          <rect x="230" y="70" width="64" height="8" rx="4" fill="#16A34A" />
          {/* Verified Session Badge */}
          <rect x="24" y="110" width="176" height="22" rx="11" fill="rgba(22,163,74,0.18)" stroke="rgba(74,222,128,0.4)" />
          <circle cx="38" cy="121" r="4" fill="#4ADE80" />
          <rect x="49" y="118" width="112" height="6" rx="3" fill="rgba(255,255,255,0.65)" />
        </svg>

        <h1 className="auth-brand-headline">Workforce operations, structured for clarity.</h1>
        <p className="auth-brand-copy">
          Manage employee records, department budgets, payroll analytics, and self-service requests
          from a single role-governed workspace.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#E2E8F0' }}>
            <ShieldCheck size={16} style={{ color: '#60A5FA', flexShrink: 0 }} />
            <span>Domain-restricted OTP verification for administrators</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#E2E8F0' }}>
            <Building2 size={16} style={{ color: '#60A5FA', flexShrink: 0 }} />
            <span>Department-scoped directory, payroll, and audit trail</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#E2E8F0' }}>
            <Lock size={16} style={{ color: '#60A5FA', flexShrink: 0 }} />
            <span>Server-side sessions with CSRF protection</span>
          </div>
        </div>
      </div>

      <div style={{ fontSize: 12.5, color: '#94A3B8' }}>
        Enterprise HR &amp; Operations Platform
      </div>
    </div>
  );
}

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LoginPage() {
  const { login, requestAdminOtp, verifyAdminOtp } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [mode, setMode] = useState('employee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [adminEmail, setAdminEmail] = useState('');
  const [otpStep, setOtpStep] = useState('request');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const otpRefs = useRef([]);

  useEffect(() => {
    if (otpStep !== 'verify') return undefined;
    const interval = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [otpStep]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handlePasswordKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleEmployeeLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your work email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      const role = normalizeRole(user?.role);
      toast.success('Signed in successfully.');
      navigate(role === 'ADMIN' ? '/admin/dashboard' : '/employee/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    if (!adminEmail.trim()) {
      setError('Enter your authorized administrator email.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestAdminOtp(adminEmail.trim());
      const mins = res?.expiresInMinutes || 5;
      setDevOtp(res?.devOtp || '');
      setSecondsLeft(mins * 60);
      setResendCooldown(30);
      setOtpDigits(['', '', '', '', '', '']);
      setOtpStep('verify');
      toast.success(res?.message || 'Verification code sent.');
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setError(err.message || 'Unable to send verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpChange = (index, val) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  };

  const fillDevOtp = () => {
    if (!devOtp) return;
    const digits = devOtp.replace(/\D/g, '').slice(0, 6).split('');
    const next = ['', '', '', '', '', ''];
    digits.forEach((d, i) => {
      next[i] = d;
    });
    setOtpDigits(next);
    otpRefs.current[5]?.focus();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const cleanedOtp = otpDigits.join('');
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setError('Enter all 6 digits of the verification code.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await verifyAdminOtp(adminEmail.trim(), cleanedOtp);
      const role = normalizeRole(user?.role);
      toast.success('Administrator signed in.');
      navigate(role === 'ADMIN' ? '/admin/dashboard' : '/employee/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoEmployee = () => {
    switchMode('employee');
    setEmail('alice@empaxis.com');
    setPassword('Employee@123');
  };

  const fillDemoAdmin = () => {
    switchMode('admin');
    setOtpStep('request');
    setAdminEmail('admin@empaxis.com');
  };

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <div className="auth-form-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 20 }}>
            <h2 className="page-title" style={{ fontSize: 23 }}>Sign in to Empaxis</h2>
            <p className="page-subtitle">Choose your portal sign-in method to continue.</p>
          </div>

          <div
            role="tablist"
            aria-label="Sign-in method"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 4,
              padding: 4,
              backgroundColor: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 20,
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'employee'}
              onClick={() => switchMode('employee')}
              style={{
                height: 36,
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: mode === 'employee' ? 'var(--color-surface)' : 'transparent',
                color: mode === 'employee' ? 'var(--color-text)' : 'var(--color-text-secondary)',
                boxShadow: mode === 'employee' ? 'var(--shadow-xs)' : 'none',
              }}
            >
              Employee Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'admin'}
              onClick={() => switchMode('admin')}
              style={{
                height: 36,
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: mode === 'admin' ? 'var(--color-surface)' : 'transparent',
                color: mode === 'admin' ? 'var(--color-text)' : 'var(--color-text-secondary)',
                boxShadow: mode === 'admin' ? 'var(--shadow-xs)' : 'none',
              }}
            >
              Admin Sign In (OTP)
            </button>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--color-danger-bg)',
                border: '1px solid var(--color-danger-border)',
                color: 'var(--color-danger)',
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          {mode === 'employee' ? (
            <form onSubmit={handleEmployeeLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-field">
                <label className="form-label" htmlFor="login-email">Work email</label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={16}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--color-text-tertiary)',
                    }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className="form-input"
                    style={{ paddingLeft: 38 }}
                    placeholder="employee@empaxis.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label" htmlFor="login-password">Password</label>
                  <Link to="/forgot-password" style={{ fontSize: 12.5, fontWeight: 500 }}>
                    Forgot password?
                  </Link>
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--color-text-tertiary)',
                    }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="form-input"
                    style={{ paddingLeft: 38, paddingRight: 40 }}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={handlePasswordKeyEvent}
                    onKeyDown={handlePasswordKeyEvent}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-text-secondary)',
                      cursor: 'pointer',
                      padding: 4,
                      display: 'inline-flex',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {capsLockOn && (
                  <span className="form-hint" style={{ color: '#B45309', fontWeight: 500 }}>
                    Caps Lock is on
                  </span>
                )}
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          ) : otpStep === 'request' ? (
            <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-field">
                <label className="form-label" htmlFor="admin-otp-email">Administrator email</label>
                <div style={{ position: 'relative' }}>
                  <ShieldCheck
                    size={16}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--color-text-tertiary)',
                    }}
                  />
                  <input
                    id="admin-otp-email"
                    type="email"
                    autoComplete="email"
                    className="form-input"
                    style={{ paddingLeft: 38 }}
                    placeholder="admin@empaxis.com"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    required
                  />
                </div>
                <span className="form-hint">
                  Restricted to authorized company domains (e.g. <strong>@empaxis.com</strong>).
                </span>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={submitting}>
                {submitting ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  fontSize: 13,
                  color: 'var(--color-text-secondary)',
                  backgroundColor: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <span>
                  Code sent to <strong style={{ color: 'var(--color-text)' }}>{adminEmail}</strong>
                </span>
                <span className="tabular-nums" style={{ fontSize: 12.5 }}>
                  {secondsLeft > 0
                    ? `Code expires in ${formatTimer(secondsLeft)}`
                    : 'Code expired — request a new OTP'}
                </span>
              </div>

              {devOtp && (
                <div
                  role="status"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--color-primary-soft)',
                    border: '1px solid #BFDBFE',
                    color: 'var(--color-navy)',
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <span style={{ marginRight: 8 }}>Local dev OTP:</span>
                    <strong className="tabular-nums" style={{ letterSpacing: '0.1em', fontSize: 15 }}>
                      {devOtp}
                    </strong>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={fillDevOtp}>
                    Use code
                  </button>
                </div>
              )}

              <div className="form-field">
                <label className="form-label">6-digit verification code</label>
                <div className="otp-grid" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      maxLength={1}
                      aria-label={`Digit ${idx + 1}`}
                      className="otp-box"
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    />
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                {submitting ? 'Verifying...' : 'Verify & Sign In'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setOtpStep('request');
                    setOtpDigits(['', '', '', '', '', '']);
                    setDevOtp('');
                    setError('');
                  }}
                  disabled={submitting}
                >
                  Change email
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm tabular-nums"
                  onClick={() => handleRequestOtp()}
                  disabled={submitting || resendCooldown > 0}
                >
                  {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* Subtle Quick-Fill Demo Pills */}
          <div
            style={{
              marginTop: 22,
              paddingTop: 16,
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Quick fill:</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemoEmployee}>
                Demo Employee
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemoAdmin}>
                Demo Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
