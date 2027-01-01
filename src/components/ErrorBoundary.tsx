import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading the store.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error.includes('insufficient permissions')
          ? 'You do not have permission to access this data.'
          : parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught app error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F6F3] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E1E1DC] rounded-2xl p-8 text-center">
            <p className="text-xs font-mono text-[#5C5C57] mb-2">No Name Shop</p>
            <h1 className="font-display text-2xl font-bold text-[#111111] mb-3">
              Unable to load this view
            </h1>
            <p className="text-sm text-[#5C5C57] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] transition-colors whitespace-nowrap"
            >
              Reload Store
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
