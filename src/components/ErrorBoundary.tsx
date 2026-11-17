import React from 'react';
import { AlertTriangle, RotateCcw, Download, Trash2 } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Невідома помилка інтерфейсу',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('TripSplit ErrorBoundary caught:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleExportBackup = () => {
    try {
      const raw = localStorage.getItem('tripsplit_trips_collection_v2') || '[]';
      const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tripsplit-emergency-backup-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  private handleResetCache = () => {
    try {
      localStorage.removeItem('tripsplit_trips_collection_v2');
      localStorage.removeItem('tripsplit_active_trip_id_v2');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen app-theme-bg flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-lg p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                Сталася несподівана помилка
              </h1>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Ваші подорожі в безпеці — ви можете зберегти резервну копію перед відновленням.
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-mono text-neutral-700 dark:text-neutral-300 break-words max-h-28 overflow-y-auto">
              {this.state.errorMessage}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Перезавантажити сторінку</span>
            </button>

            <button
              type="button"
              onClick={this.handleExportBackup}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
            >
              <Download className="w-4 h-4" />
              <span>Завантажити аварійний бекап JSON</span>
            </button>

            <button
              type="button"
              onClick={this.handleResetCache}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Очистити кеш і скинути до демо</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
