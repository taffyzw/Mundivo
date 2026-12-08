import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  props: AppErrorBoundaryProps;

  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.props = props;
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled Mundivo UI error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen grid place-items-center bg-[#F7F2E7] p-5">
          <div className="max-w-lg w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
            <h1 className="text-xl font-black text-[#1B3C2B]">Mundivo hit an unexpected error</h1>
            <p className="text-sm text-stone-600">
              Your account data has not been changed. Reload the page to continue. If the problem repeats, contact Mundivo support with the time it occurred.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-[#1B3C2B] py-3 text-sm font-bold text-white"
            >
              Reload Mundivo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
