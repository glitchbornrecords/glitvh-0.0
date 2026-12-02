import React from 'react';
import { Services } from '../services/ServiceProviders';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering issue',
    };
  }

  public componentDidCatch(error: Error): void {
    console.error('GlitchBorn boundary caught error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    Services.save.clear();
    window.location.reload();
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="portrait-stage-backdrop">
        <div className="portrait-theatre-frame flex items-center justify-center p-6">
          <div className="stone-panel flex w-full max-w-sm flex-col gap-3 p-5 text-center">
            <h1 className="font-glitch text-xl text-[#F3E8FF]">Signal Interrupted</h1>
            <p className="text-xs leading-relaxed text-[#B8AED6]">
              The sanctuary encountered a browser error while loading. Reload to reconnect, or
              reset your local save if cached data is out of sync.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="stone-button-primary min-h-[46px] font-display text-xs font-bold text-white cursor-pointer"
              >
                Reload Sanctuary
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="stone-button min-h-[44px] font-display text-xs font-semibold text-[#FDA4AF] cursor-pointer"
              >
                Reset Local Save & Reload
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
