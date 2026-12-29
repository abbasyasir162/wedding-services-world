import React from 'react';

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

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9EC] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border-l-4 border-[#8B0000] rounded-2xl shadow-lg p-6 text-center space-y-3">
            <h1 className="text-xl font-black text-[#8B0000]">Kuch Masla Aa Gaya</h1>
            <p className="text-sm text-[#5C3A21]">
              Page dobara load karke koshish karein.
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map((k) => caches.delete(k)));
                  }
                  if ('serviceWorker' in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map((r) => r.unregister()));
                  }
                } catch {
                  // Ignore cleanup errors and reload anyway
                }
                window.location.reload();
              }}
              className="min-h-[44px] px-5 py-2 bg-[#8B0000] text-[#FFD700] font-bold rounded-lg"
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
