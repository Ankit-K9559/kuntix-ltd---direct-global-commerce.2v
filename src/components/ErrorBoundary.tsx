import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b1519] text-[#f5f3ec] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#10191e] border border-white/15 p-8 space-y-4">
            <div className="eyebrow">KUNTIX LTD</div>
            <h1 className="font-display text-2xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="text-sm text-neutral-300 leading-relaxed">
              The application encountered an unexpected error. You can reload to resume your
              session.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.assign('/');
              }}
              className="btn orange w-full"
            >
              Return to Marketplace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
