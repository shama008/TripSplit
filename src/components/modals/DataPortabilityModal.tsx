import { useState, useRef, useCallback } from 'react';
import { Trip } from '../../domain/types';
import {
  exportExpensesToCsv,
  exportTripToJson,
  serializeTripBackup,
  importTripFromJson,
  downloadFile,
  sanitizeFilename,
  ImportResult,
} from '../../domain/dataPortability';
import {
  X,
  Download,
  Upload,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileUp,
} from 'lucide-react';

interface DataPortabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onImportTrip: (trip: Trip) => void;
}

type TabId = 'csv' | 'json-export' | 'json-import';

export function DataPortabilityModal({
  isOpen,
  onClose,
  trip,
  onImportTrip,
}: DataPortabilityModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>('csv');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importedFileName, setImportedFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'csv', label: 'CSV', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'json-export', label: 'Бекап', icon: <Download className="w-4 h-4" /> },
    { id: 'json-import', label: 'Імпорт', icon: <Upload className="w-4 h-4" /> },
  ];

  const handleCsvExport = () => {
    const csv = exportExpensesToCsv(trip);
    const filename = `${sanitizeFilename(trip.name)}_expenses.csv`;
    downloadFile(csv, filename, 'text/csv;charset=utf-8');
  };

  const handleJsonExport = () => {
    const backup = exportTripToJson(trip);
    const json = serializeTripBackup(backup);
    const filename = `${sanitizeFilename(trip.name)}_backup.json`;
    downloadFile(json, filename, 'application/json;charset=utf-8');
  };

  const processFile = (file: File) => {
    setImportedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result;
      if (typeof content === 'string') {
        const result = importTripFromJson(content);
        setImportResult(result);
      }
    };
    reader.readAsText(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // Reset file input so the same file can be re-selected
    e.target.value = '';
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  if (!isOpen) return null;

  const handleConfirmImport = () => {
    if (importResult?.success && importResult.trip) {
      onImportTrip(importResult.trip);
      setImportResult(null);
      setImportedFileName('');
      onClose();
    }
  };

  const handleResetImport = () => {
    setImportResult(null);
    setImportedFileName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Експорт та імпорт даних"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card-theme rounded-xl max-w-lg w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileJson className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                Експорт та імпорт даних
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Резервне копіювання, перенесення, завантаження таблиці
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-4 flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id !== 'json-import') handleResetImport();
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                  : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* ── CSV Export Tab ── */}
          {activeTab === 'csv' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-700/70">
                <h4 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
                  Таблиця витрат у форматі CSV
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">
                  Завантажте файл, який відкривається в Excel, Google Sheets або Numbers.
                  Містить усі {trip.expenses.length} чеків з датами, сумами, категоріями та
                  розподілом.
                </p>
                <div className="flex items-center gap-3 text-xs text-neutral-600 dark:text-neutral-300">
                  <span className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-700 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-600">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {trip.expenses.length} витрат
                  </span>
                  <span className="text-neutral-400">•</span>
                  <span>{trip.baseCurrency}</span>
                </div>
              </div>

              <button
                onClick={handleCsvExport}
                disabled={trip.expenses.length === 0}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold btn-accent transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Завантажити CSV
              </button>

              {trip.expenses.length === 0 && (
                <p className="text-xs text-neutral-400 text-center">
                  У подорожі ще немає витрат для експорту.
                </p>
              )}
            </div>
          )}

          {/* ── JSON Export Tab ── */}
          {activeTab === 'json-export' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-700/70">
                <h4 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
                  Повний бекап подорожі
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">
                  JSON-файл з усіма даними: учасники, витрати, маршрут, чек-лист, розрахунки,
                  бюджет і каса. Використовуйте для перенесення на інший пристрій або
                  відновлення.
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                  <span className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-700 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-600">
                    <span className="font-mono-num font-bold">{trip.participants.length}</span> учасників
                  </span>
                  <span className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-700 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-600">
                    <span className="font-mono-num font-bold">{trip.expenses.length}</span> витрат
                  </span>
                  <span className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-700 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-600">
                    <span className="font-mono-num font-bold">{trip.itinerary.length}</span> маршрутних точок
                  </span>
                  <span className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-700 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-600">
                    <span className="font-mono-num font-bold">{trip.packingList.length}</span> речей у списку
                  </span>
                </div>
              </div>

              <button
                onClick={handleJsonExport}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold btn-accent transition shadow-sm"
              >
                <Download className="w-4 h-4" />
                Завантажити JSON-бекап
              </button>
            </div>
          )}

          {/* ── JSON Import Tab ── */}
          {activeTab === 'json-import' && (
            <div className="space-y-4">
              {!importResult ? (
                <>
                  {/* Drop zone */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative cursor-pointer p-8 rounded-xl border-2 border-dashed transition text-center ${
                      isDragging
                        ? 'border-accent bg-accent/5'
                        : 'border-neutral-300 dark:border-neutral-600 hover:border-accent/60 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <FileUp className="w-10 h-10 mx-auto mb-3 text-neutral-400 dark:text-neutral-500" />
                    <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {isDragging ? 'Відпустіть файл тут' : 'Перетягніть JSON-файл сюди'}
                    </p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">
                      або натисніть щоб обрати файл з комп'ютера
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-700/70 text-xs text-neutral-500 dark:text-neutral-400">
                    Підтримується JSON-бекап від TripSplit або сирий JSON-об&apos;єкт подорожі.
                    Імпортована подорож буде додана як нова, існуючі дані не будуть змінені.
                  </div>
                </>
              ) : importResult.success && importResult.trip ? (
                <>
                  {/* Success preview */}
                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                        Файл валідний
                      </span>
                    </div>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-3">
                      {importedFileName}
                    </p>

                    <div className="space-y-1.5 text-xs text-neutral-700 dark:text-neutral-300">
                      <div className="flex justify-between">
                        <span>Назва подорожі:</span>
                        <span className="font-semibold">{importResult.trip.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Напрямок:</span>
                        <span className="font-semibold">{importResult.trip.destination}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Учасників:</span>
                        <span className="font-mono-num font-semibold">{importResult.trip.participants.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Витрат:</span>
                        <span className="font-mono-num font-semibold">{importResult.trip.expenses.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Валюта:</span>
                        <span className="font-semibold">{importResult.trip.baseCurrency}</span>
                      </div>
                    </div>
                  </div>

                  {/* Warnings */}
                  {importResult.warnings.length > 0 && (
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs">
                      <div className="flex items-center gap-1.5 mb-1 text-amber-700 dark:text-amber-400 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Попередження
                      </div>
                      <ul className="space-y-0.5 text-amber-600 dark:text-amber-400">
                        {importResult.warnings.map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={handleResetImport}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition border border-neutral-200 dark:border-neutral-700"
                    >
                      Скасувати
                    </button>
                    <button
                      onClick={handleConfirmImport}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold btn-accent transition shadow-sm"
                    >
                      <Upload className="w-4 h-4" />
                      Імпортувати
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Error state */}
                  <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                      <span className="text-sm font-semibold text-red-800 dark:text-red-300">
                        Помилка імпорту
                      </span>
                    </div>
                    <p className="text-xs text-red-600 dark:text-red-400 mb-2">
                      {importedFileName}
                    </p>
                    <ul className="space-y-1 text-xs text-red-700 dark:text-red-400">
                      {importResult.errors.map((err, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-red-400 mt-0.5">•</span>
                          <span>{err}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={handleResetImport}
                    className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition border border-neutral-200 dark:border-neutral-700"
                  >
                    Спробувати інший файл
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-neutral-50 dark:bg-neutral-800/60 border-t border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between">
          <span className="text-[11px] text-neutral-400">
            Шорткат:{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-700 font-mono text-[10px] font-bold text-neutral-700 dark:text-neutral-300 border border-neutral-300/80 dark:border-neutral-700">
              D
            </kbd>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600 transition"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
}

