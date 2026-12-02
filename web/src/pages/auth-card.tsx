import type { ReactNode } from 'react';
import { ApiError } from '../api/client';

// The card shared by sign-in, invitation acceptance, password recovery and the VM-001 gate screens.
export function AuthCard({ title, intro, children, foot }: { title: string; intro: string; children: ReactNode; foot?: ReactNode }) {
  return (
    // Screenshot 122618: a near-black panel with the ICON wordmark only (no tagline, T026 decision 6), and the form on the light side.
    <main className="auth">
      <div className="auth-brand-panel">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">I</span>
          <span>ICON</span>
        </div>
      </div>
      <div className="auth-form-panel">
      <div className="auth-card">
        <div className="auth-heading">
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        {children}
        {foot ? <div className="auth-foot">{foot}</div> : null}
      </div>
      </div>
    </main>
  );
}

export function messageOf(caught: unknown, fallback: string): string {
  if (caught instanceof ApiError) {
    const fields = caught.body.fields ? Object.values(caught.body.fields) : [];
    return fields.length > 0 ? fields.join(' ') : caught.message;
  }
  return caught instanceof Error ? caught.message : fallback;
}

export function waitOf(caught: unknown): number | null {
  if (caught instanceof ApiError && caught.body.code === 'RESEND_COOLDOWN') {
    const wait = (caught.body as { wait_seconds?: number }).wait_seconds;
    return typeof wait === 'number' ? wait : null;
  }
  return null;
}
