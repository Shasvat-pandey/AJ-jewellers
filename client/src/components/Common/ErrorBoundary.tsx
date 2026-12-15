import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#2A0A10] text-[#FDFBF7] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md bg-[#3B0E17]/80 border border-[#C9A24B]/30 rounded-2xl p-8 backdrop-blur-md shadow-2xl">
            <h1 className="font-serif text-3xl text-[#C9A24B] mb-4">AJ JEWELLERS</h1>
            <p className="text-white/80 font-jost text-sm mb-6 leading-relaxed">
              We encountered a temporary display issue while loading this page.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-2.5 bg-[#C9A24B] text-[#2A0A10] font-jost text-xs uppercase tracking-widest font-semibold rounded-lg hover:bg-[#D4AF37] transition-all cursor-pointer"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

