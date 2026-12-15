import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: extractFriendlyErrorMessage(error),
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4EB] flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full bg-white border border-[#E8E7DF] rounded-[16px] p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F4EB] text-[#B4463B]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-editorial text-2xl font-semibold text-[#252B26] mb-2">
              Something interrupted your reading
            </h1>
            <p className="text-sm text-[#777D76] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#244C3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1B3A2C] transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Return to Pustaka
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
