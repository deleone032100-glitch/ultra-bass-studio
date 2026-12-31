import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Edit3,
  FolderOpen,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ProTemplate } from '../utils/templatesDb';

interface TemplateManagerModalProps {
  open: boolean;
  templates: ProTemplate[];
  selectedTemplateId: string;
  defaultTemplateId: string | null;
  onClose: () => void;
  onApplyTemplate: (tpl: ProTemplate) => void;
  onSaveNewTemplate: (name: string, includeBackground: boolean) => void;
  onOverwriteTemplate: (tpl: ProTemplate, includeBackground: boolean) => void;
  onRenameTemplate: (tpl: ProTemplate, nextName: string) => void;
  onDuplicateTemplate: (tpl: ProTemplate) => void;
  onDeleteTemplate: (tpl: ProTemplate) => void;
  onToggleDefaultTemplate: (tpl: ProTemplate) => void;
  onExportJson: (tpl: ProTemplate) => void;
  onImportJson: (file: File) => void;
}

export const TemplateManagerModal: React.FC<TemplateManagerModalProps> = ({
  open,
  templates,
  selectedTemplateId,
  defaultTemplateId,
  onClose,
  onApplyTemplate,
  onSaveNewTemplate,
  onOverwriteTemplate,
  onRenameTemplate,
  onDuplicateTemplate,
  onDeleteTemplate,
  onToggleDefaultTemplate,
  onExportJson,
  onImportJson,
}) => {
  const [newName, setNewName] = useState('');
  const [includeBg, setIncludeBg] = useState(false);

  if (!open) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim() || 'Mi Plantilla Pro';
    onSaveNewTemplate(trimmed, includeBg);
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Gestor de Plantillas Pro"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-[#0b101d] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-base font-black text-white">
                Gestor de Plantillas Pro (IndexedDB)
              </h2>
              <p className="text-xs text-slate-400">
                Guarda diseño, logo, bocinas y audio. Cambio rápido sin borrar tu canción ni foto.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestor de plantillas"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Save New + Import Bar */}
        <div className="space-y-3 border-b border-slate-800 bg-slate-950/60 px-5 py-3.5">
          <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre de nueva plantilla (ej. Troca Nocturna Pro)"
              className="min-h-[42px] min-w-[200px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-white outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-black text-slate-950 transition active:scale-95"
            >
              <BookmarkPlus className="h-4 w-4" />
              Guardar Plantilla
            </button>

            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-200 hover:border-sky-400/50">
              <Upload className="h-4 w-4 text-sky-400" />
              Importar (.json)
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportJson(f);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </form>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-300">
            <input
              type="checkbox"
              checked={includeBg}
              onChange={(e) => setIncludeBg(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 accent-sky-400"
            />
            Incluir fondo actual dentro de la plantilla (opcional, desactivado por defecto)
          </label>
        </div>

        {/* Visual Template Gallery */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((tpl) => {
              const isSelected = tpl.id === selectedTemplateId;
              const isDefault = tpl.id === defaultTemplateId;
              return (
                <div
                  key={tpl.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3 transition ${
                    isSelected
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div className="flex gap-3">
                    {/* Thumbnail */}
                    <div className="flex h-24 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                      {tpl.thumbnailDataUrl ? (
                        <img
                          src={tpl.thumbnailDataUrl}
                          alt={tpl.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-slate-500">
                          {tpl.config.videoFormat}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="truncate text-sm font-extrabold text-white">
                          {tpl.builtIn ? `★ ${tpl.name}` : tpl.name}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                          {tpl.config.videoFormat}
                        </span>
                        {tpl.logoDataUrl && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            Logo PNG
                          </span>
                        )}
                        {isDefault && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            Predeterminada
                          </span>
                        )}
                      </div>

                      <p className="truncate text-[11px] text-slate-400">
                        Onda: {tpl.config.waveStyle}
                      </p>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyTemplate(tpl);
                        onClose();
                      }}
                      className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg bg-sky-500 px-2.5 text-xs font-black text-slate-950 active:scale-95"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Aplicar
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleDefaultTemplate(tpl)}
                      title="Marcar como predeterminada al abrir"
                      className={`flex h-[34px] w-[34px] items-center justify-center rounded-lg border transition ${
                        isDefault
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-amber-300'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isDefault ? 'fill-amber-300' : ''}`} />
                    </button>

                    {!tpl.builtIn && (
                      <button
                        type="button"
                        onClick={() => onOverwriteTemplate(tpl, includeBg)}
                        title="Actualizar / Sobrescribir con ajustes actuales"
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 hover:text-sky-300"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDuplicateTemplate(tpl)}
                      title="Duplicar plantilla"
                      className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    {!tpl.builtIn && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = window.prompt('Nuevo nombre para la plantilla:', tpl.name);
                          if (next && next.trim()) onRenameTemplate(tpl, next.trim());
                        }}
                        title="Renombrar"
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onExportJson(tpl)}
                      title="Exportar plantilla (.json)"
                      className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 hover:text-emerald-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>

                    {!tpl.builtIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl)}
                        title="Eliminar plantilla"
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
