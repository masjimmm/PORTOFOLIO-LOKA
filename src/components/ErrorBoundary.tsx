import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  sectionName?: string;
  compact?: boolean;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Terjadi kesalahan saat menampilkan komponen.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Akses data cloud tertahan (${parsed.operationType || 'operasi'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  componentDidCatch(error: Error) {
    console.error(
      `Application ErrorBoundary caught${this.props.sectionName ? ` (${this.props.sectionName})` : ''}:`,
      error
    );
  }

  render() {
    if (this.state.hasError) {
      if (this.props.compact) {
        return (
          <div className="drafting-card p-6 sm:p-8 space-y-3.5 text-center my-4">
            <p className="text-[11px] font-mono-tech uppercase tracking-[0.14em] text-[#F59E0B]">
              SYSTEM RECOVERY {this.props.sectionName ? `// ${this.props.sectionName}` : ''}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Komponen mengalami kendala sementara
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 bg-[#06B6D4] hover:bg-[#22D3EE] text-[#0B0F17] text-xs font-mono-tech font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Muat Ulang Modul
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-blueprint-canvas bg-[#0B0F17] px-6 py-12 text-[#F8FAFC]">
          <div className="max-w-lg w-full drafting-card drafting-corners p-8 space-y-4">
            <p className="text-xs font-mono-tech uppercase tracking-[0.14em] text-[#F59E0B]">
              FAULT RECOVERY // BIM PORTFOLIO
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Terjadi kendala saat memuat data
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2.5 bg-[#06B6D4] hover:bg-[#22D3EE] text-[#0B0F17] text-xs font-mono-tech font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.reload();
                }}
                className="px-4 py-2.5 border border-[#1E293B] bg-[#0B0F17] hover:border-[#06B6D4] text-[#CBD5E1] hover:text-[#F8FAFC] text-xs font-mono-tech uppercase tracking-wider transition-colors cursor-pointer"
              >
                Muat Ulang Halaman
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
