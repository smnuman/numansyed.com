import React from 'react';
import { isChunkLoadError } from './lazyWithReload';
import styles from './ErrorBoundary.module.css';

export const ErrorFallback = ({ error, variant }) => {
  const stale = isChunkLoadError(error);
  return (
    <div className={variant === 'app' ? styles.app : styles.page} role="alert" data-error-boundary={variant}>
      <h1 className={styles.title}>{stale ? 'This page needs a reload' : 'This page could not be shown'}</h1>
      <p className={styles.text}>
        {stale
          ? 'The site was updated while this tab was open, so part of the page could not load.'
          : 'Something went wrong while showing this page.'}
      </p>
      {error?.message && <p className={styles.detail}>{String(error.message).slice(0, 200)}</p>}
      <button type="button" className={styles.button} onClick={() => window.location.reload()}>Reload</button>
      <p className={styles.hint}>
        If reloading does not help, clear site data for numansyed.com in the browser settings, then open the page again.
      </p>
    </div>
  );
};

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  componentDidCatch(error, info) {
    console.error('numansyed.com: page error', error, info?.componentStack || '');
  }

  render() {
    if (this.state.error) return <ErrorFallback error={this.state.error} variant={this.props.variant || 'page'} />;
    return this.props.children;
  }
}
