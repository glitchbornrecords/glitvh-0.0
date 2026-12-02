import React from 'react';
import { Services } from '../services/ServiceProviders';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  confirmReset: boolean;
  showDetails: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
    confirmReset: false,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering issue',
      confirmReset: false,
    };
  }

  public componentDidCatch(error: Error): void {
    console.error('GlitchBorn boundary caught error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    if (!this.state.confirmReset) {
      this.setState({ confirmReset: true });
      return;
    }
    Services.save.clear();
    window.location.reload();
  };

  private toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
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

            {/* Collapsible Technical Error Detail Box */}
            <div className="text-left">
              <button
                type="button"
                onClick={this.toggleDetails}
                aria-expanded={this.state.showDetails}
                className="flex w-full items-center justify-between rounded-lg bg-[#0B0914]/85 px-3 py-2 text-[11px] font-semibold text-[#C084FC] cursor-pointer"
              >
                <span>Technical Details</span>
                <span className="font-mono-num text-[10px] text-[#9E93BA]">
                  {this.state.showDetails ? 'Hide ▲' : 'Show ▼'}
                </span>
              </button>
              {this.state.showDetails && (
                <pre className="mt-1.5 max-h-32 overflow-auto rounded-lg border border-white/[0.08] bg-[#07050D] p-2.5 font-mono text-[11px] leading-snug text-[#FDA4AF] whitespace-pre-wrap break-words select-text">
                  {this.state.message || 'Unknown error'}
                </pre>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-1">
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
                className={`min-h-[44px] font-display text-xs font-semibold cursor-pointer ${
                  this.state.confirmReset
                    ? 'stone-button-crimson text-white'
                    : 'stone-button text-[#FDA4AF]'
                }`}
              >
                {this.state.confirmReset
                  ? 'Tap Again to Wipe Local Save & Reload'
                  : 'Reset Local Save & Reload'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
