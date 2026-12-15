import { Component } from 'react';
import { RefreshCw, Home } from 'lucide-react';
import { Card } from '../ui';
import { Art } from '../art/Art';

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unable to load this screen cleanly.',
    };
  }

  componentDidCatch() {
    // Error handled cleanly via fallback UI; keep local and silent.
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="min-h-dvh flex items-center justify-center p-4"
        style={{ backgroundColor: 'var(--kp-bg)', color: 'var(--kp-text)' }}
      >
        <Card className="max-w-md w-full p-6 sm:p-8 text-center space-y-4">
          <div className="flex justify-center">
            <Art
              id="spot.offline"
              alt="Pip holding an unplugged cable"
              priority
              style={{ height: 120, width: 'auto', maxWidth: '100%' }}
              className="object-contain select-none"
            />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold">Connection or Module Interruption</h1>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
              A route chunk or view failed to load. Check your connection or reload to restore KeyPilot.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reload</span>
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.assign('/');
              }}
              className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Go Home</span>
            </button>
          </div>
        </Card>
      </div>
    );
  }
}

export default AppErrorBoundary;
