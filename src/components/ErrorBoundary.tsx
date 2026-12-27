import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#090a0c] px-6 text-center text-[#f4f4f2]">
          <div className="max-w-sm space-y-3 border border-white/15 bg-[#121317] p-6">
            <h2 className="text-lg">Something went wrong</h2>
            <p className="text-sm text-[#a8abb2]">
              Please reload the page to restore the showroom and your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 bg-[#f4f4f2] px-4 py-2 text-xs font-medium text-[#090a0c] hover:bg-white transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
