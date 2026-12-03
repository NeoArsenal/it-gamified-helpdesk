import React, { useState, useEffect } from 'react';
import { MapPin, Layers, Hash, X, Check, Loader2, Lock } from 'lucide-react';

interface LocationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultValues?: {
    sede?: string;
    local?: string;
    departamento?: string;
    area?: string;
    codigoEstacion?: string;
    soloTI?: boolean;
  };
  existingSedes: string[];
  existingLocales: string[];
  existingAreas: string[];
  onGuardar: (data: {
    sede: string;
    local: string;
    departamento: string;
    area: string;
    codigoEstacion?: string;
    soloTI?: boolean;
  }) => Promise<void>;
}

export function LocationFormModal({
  isOpen,
  onClose,
  defaultValues,
  existingSedes,
  existingLocales,
  existingAreas,
  onGuardar,
}: LocationFormModalProps) {
  const [sede, setSede] = useState('');
  const [local, setLocal] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [area, setArea] = useState('');
  const [codigoEstacion, setCodigoEstacion] = useState('');
  const [soloTI, setSoloTI] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSede(defaultValues?.sede || '');
      setLocal(defaultValues?.local || '');
      setDepartamento(defaultValues?.departamento || '');
      setArea(defaultValues?.area || '');
      setCodigoEstacion(defaultValues?.codigoEstacion || '');
      setSoloTI(defaultValues?.soloTI ?? false);
    }
  }, [isOpen, defaultValues]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sede.trim() || !departamento.trim() || !area.trim()) return;
    setSaving(true);
    try {
      await onGuardar({
        sede: sede.trim(),
        local: local.trim() || 'Principal',
        departamento: departamento.trim(),
        area: area.trim(),
        codigoEstacion: codigoEstacion.trim() || undefined,
        soloTI,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-base sm:text-lg tracking-tight">
                Nueva Estación / Piso / Ubicación
              </h3>
              <p className="text-xs text-slate-400">
                Jerarquía: Sede › Piso / Local › Área › Estación
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>1. Sede <span className="text-red-500">*</span></span>
              </label>
              <input
                type="text"
                required
                list="sedes-suggestions"
                value={sede}
                onChange={(e) => setSede(e.target.value)}
                placeholder="Ej: San Isidro, SJL, Tower 1"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <datalist id="sedes-suggestions">
                {existingSedes.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>2. Piso / Local / Edificio <span className="text-red-500">*</span></span>
              </label>
              <input
                type="text"
                required
                list="locales-suggestions"
                value={local}
                onChange={(e) => setLocal(e.target.value)}
                placeholder="Ej: Primer Piso, Segundo Piso, Casona..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <datalist id="locales-suggestions">
                {Array.from(new Set([...existingLocales, 'Primer Piso', 'Segundo Piso', 'Tercer Piso', 'Cuarto Piso', 'Sótano', 'Casona', 'Clínica SI'])).map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Atajos rápidos de pisos / locales */}
          <div className="flex flex-wrap items-center gap-1.5 -mt-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Pisos rápidos:</span>
            {['Primer Piso', 'Segundo Piso', 'Tercer Piso', 'Sótano', 'Casona'].map((piso) => (
              <button
                key={piso}
                type="button"
                onClick={() => setLocal(piso)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                  local.toLowerCase() === piso.toLowerCase()
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                {piso}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>3. Área / Departamento <span className="text-red-500">*</span></span>
              </label>
              <input
                type="text"
                required
                list="areas-suggestions"
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value)}
                placeholder="Ej: Admisión, Caja, Laboratorio..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <datalist id="areas-suggestions">
                {existingAreas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                <span>Código Estación (Opcional)</span>
              </label>
              <input
                type="text"
                maxLength={25}
                value={codigoEstacion}
                onChange={(e) => setCodigoEstacion(e.target.value)}
                placeholder="Ej: 00001"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              <span>4. Nombre de la Estación / Puesto <span className="text-red-500">*</span></span>
            </label>
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Ej: Admisión Ambulatoria, Informes, Consultorio 304..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-violet-500 outline-none"
            />
          </div>

          {/* Opción: Módulo Interno Solo TI (oculto en el Portal de Tickets) */}
          <label className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-all select-none ${
            soloTI
              ? 'bg-slate-900 text-white border-slate-800 shadow-sm'
              : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100/70'
          }`}>
            <input
              type="checkbox"
              checked={soloTI}
              onChange={(e) => setSoloTI(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Lock className={`w-3.5 h-3.5 ${soloTI ? 'text-amber-400' : 'text-slate-400'}`} />
                <span>Solo visible para TI (Ocultar en Portal de Tickets)</span>
              </div>
              <p className={`text-[11px] mt-0.5 leading-snug ${soloTI ? 'text-slate-300' : 'text-slate-500'}`}>
                Ideal para Sistema de Turnos (TV + NUC), Racks, Switches, Cámaras o Servidores que el personal no reporta directamente.
              </p>
            </div>
          </label>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-[11px] text-slate-600 flex items-center gap-2 flex-wrap">
            <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>Vista previa:</span>
            <span className="font-bold text-blue-700">{sede || 'Sede'}</span>
            <span className="text-slate-400">›</span>
            <span className="font-bold text-amber-700">{local || 'Principal'}</span>
            <span className="text-slate-400">›</span>
            <span className="font-bold text-emerald-700">{departamento || 'Área'}</span>
            <span className="text-slate-400">›</span>
            <span className="font-bold text-violet-700">
              {codigoEstacion ? `${codigoEstacion}-` : ''}
              {area || 'Estación'}
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !sede.trim() || !departamento.trim() || !area.trim()}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{saving ? 'Guardando...' : 'Crear Estación'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
