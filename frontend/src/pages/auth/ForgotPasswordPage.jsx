import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/apiClient';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/auth/forgot-password', { email: email.trim() }, { skipAuthRedirect: true });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to process your request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-form-panel" style={{ minHeight: '100vh' }}>
      <div className="auth-card">
        <Link
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            color: 'var(--color-text-secondary)',
            marginBottom: 18,
          }}
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>

        {sent ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ color: 'var(--color-success)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={20} />
              <span style={{ fontWeight: 600, fontSize: 15 }}>Reset instructions sent</span>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              If an account matches <strong>{email}</strong>, a password reset token has been generated
              (valid for 15 minutes).
            </p>
            <Link to="/reset-password" className="btn btn-primary" style={{ marginTop: 8 }}>
              Enter reset token
            </Link>
          </div>
        ) : (
          <>
            <h1 className="page-title" style={{ fontSize: 21 }}>Reset your password</h1>
            <p className="page-subtitle" style={{ marginBottom: 20 }}>
              Enter your work email and we will issue a time-limited reset token.
            </p>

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

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-field">
                <label className="form-label" htmlFor="forgot-email">Work email</label>
                <input
                  id="forgot-email"
                  type="email"
                  className="form-input"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
