'use client';

import { Component } from 'react';

/** Catches render crashes so visitors see a recovery screen instead of a blank page. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // Reported to /api/client-error by the global window error handler in main.jsx
    // eslint-disable-next-line no-console
    console.error('UI error caught by boundary:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto max-w-xl px-4 py-28 text-center">
        <h1 className="font-heading text-3xl font-extrabold text-forest">Something went wrong</h1>
        <p className="mt-3 text-sm text-charcoal-muted">
          The page hit an unexpected problem. Reloading usually fixes it. If it keeps happening, email our export desk and we will help right away.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-forest px-6 py-3 text-sm font-bold text-white">
            Reload page
          </button>
          <a href="/" className="rounded-full border border-forest/20 px-6 py-3 text-sm font-bold text-forest">
            Go home
          </a>
        </div>
      </div>
    );
  }
}
