import React, { useState, useEffect } from 'react';
import { Edit3, X, Check, Loader2, Layers, Building2, MapPin, Hash, ArrowRightLeft, Lock } from 'lucide-react';

export interface RenameTarget {
  nivel: 'SEDE' | 'LOCAL' | 'DEPARTAMENTO' | 'ESTACION';
  sedeActual: string;
  localActual?: string;
  departamentoActual?: string;
  estacionActual?: string;
  codigoEstacionActual?: string | null;
  soloTIActual?: boolean;
}

interface RenameLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: RenameTarget | null;
  existingLocales: string[];
  existingAreas: string[];
  onGuardar: (payload: {
    nivel: 'SEDE' | 'LOCAL' | 'DEPARTAMENTO' | 'ESTACION';
    sedeActual: string;
    localActual?: string;
    departamentoActual?: string;
    estacionActual?: string;
    nuevaSede?: string;
    nuevoLocal?: string;
    nuevoDepartamento?: string;
    nuevaEstacion?: string;
    nuevoCodigoEstacion?: string;
    nuevoSoloTI?: boolean;
  }) => Promise<void>;
}

const PISOS_SUGERIDOS = [
  'Primer Piso',
  'Segundo Piso',
  'Tercer Piso',
  'Cuarto Piso',
  'Sótano',
  'Clínica SI',
  'Casona',
  'Carrión',
];

export function RenameLocationModal({
  isOpen,
  onClose,
  target,
  existingLocales,
  existingAreas,
  onGuardar,
}: RenameLocationModalProps) {
  const [nuevaSede, setNuevaSede] = useState('');
  const [nuevoLocal, setNuevoLocal] = useState('');
  const [nuevoDepartamento, setNuevoDepartamento] = useState('');
  const [nuevaEstacion, setNuevaEstacion] = useState('');
  const [nuevoCodigoEstacion, setNuevoCodigoEstacion] = useState('');
  const [nuevoSoloTI, setNuevoSoloTI] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && target) {
      setNuevaSede(target.sedeActual || '');
      setNuevoLocal(target.localActual || '');
      setNuevoDepartamento(target.departamentoActual || '');
      setNuevaEstacion(target.estacionActual || '');
      setNuevoCodigoEstacion(target.codigoEstacionActual || '');
      setNuevoSoloTI(!!target.soloTIActual);
    }
  }, [isOpen, target]);

  if (!isOpen || !target) return null;

  const tituloPorNivel = {
    SEDE: 'Renombrar Sede',
    LOCAL: 'Renombrar Piso / Local',
    DEPARTAMENTO: 'Editar o Mover Área',
    ESTACION: 'Editar o Mover Estación',
  }[target.nivel];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onGuardar({
        nivel: target.nivel,
        sedeActual: target.sedeActual,
        localActual: target.localActual,
        departamentoActual: target.departamentoActual,
        estacionActual: target.estacionActual,
        nuevaSede: target.nivel === 'SEDE' ? nuevaSede.trim() : undefined,
        nuevoLocal:
          target.nivel === 'LOCAL' || target.nivel === 'DEPARTAMENTO' || target.nivel === 'ESTACION'
            ? nuevoLocal.trim()
            : undefined,
        nuevoDepartamento:
          target.nivel === 'DEPARTAMENTO' || target.nivel === 'ESTACION'
            ? nuevoDepartamento.trim()
            : undefined,
        nuevaEstacion: target.nivel === 'ESTACION' ? nuevaEstacion.trim() : undefined,
        nuevoCodigoEstacion: target.nivel === 'ESTACION' ? nuevoCodigoEstacion.trim() : undefined,
        nuevoSoloTI: target.nivel === 'ESTACION' ? nuevoSoloTI : undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-base tracking-tight">{tituloPorNivel}</h3>
              <p className="text-[11px] text-slate-500">
                {target.sedeActual}
                {target.localActual ? ` › ${target.localActual}` : ''}
                {target.departamentoActual ? ` › ${target.departamentoActual}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {target.nivel === 'SEDE' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" /> Nuevo Nombre de Sede
              </label>
              <input
                type="text"
                required
                value={nuevaSede}
                onChange={(e) => setNuevaSede(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          )}

          {(target.nivel === 'LOCAL' || target.nivel === 'DEPARTAMENTO' || target.nivel === 'ESTACION') && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>
                  {target.nivel === 'LOCAL' ? 'Nuevo Nombre del Piso / Local' : 'Piso / Local (puedes moverlo aquí)'}
                </span>
              </label>
              <input
                type="text"
                required
                list="rename-locales-list"
                value={nuevoLocal}
                onChange={(e) => setNuevoLocal(e.target.value)}
                placeholder="Ej: Primer Piso, Segundo Piso, Casona..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <datalist id="rename-locales-list">
                {Array.from(new Set([...existingLocales, ...PISOS_SUGERIDOS])).map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>

              {/* Chips rápidos para renombrar/mover piso en 1 clic */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {['Primer Piso', 'Segundo Piso', 'Tercer Piso', 'Sótano', 'Casona', 'Clínica SI'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setNuevoLocal(chip)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                      nuevoLocal.toLowerCase() === chip.toLowerCase()
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(target.nivel === 'DEPARTAMENTO' || target.nivel === 'ESTACION') && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{target.nivel === 'DEPARTAMENTO' ? 'Nombre del Área / Departamento' : 'Área / Departamento'}</span>
              </label>
              <input
                type="text"
                required
                list="rename-areas-list"
                value={nuevoDepartamento}
                onChange={(e) => setNuevoDepartamento(e.target.value)}
                placeholder="Ej: Admisión, Emergencia, Farmacia..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <datalist id="rename-areas-list">
                {existingAreas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
          )}

          {target.nivel === 'ESTACION' && (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nombre de la Estación
                </label>
                <input
                  type="text"
                  required
                  value={nuevaEstacion}
                  onChange={(e) => setNuevaEstacion(e.target.value)}
                  placeholder="Ej: Admisión Ambulatoria"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-slate-400" /> Código
                </label>
                <input
                  type="text"
                  value={nuevoCodigoEstacion}
                  onChange={(e) => setNuevoCodigoEstacion(e.target.value)}
                  placeholder="00001"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
          )}

          {target.nivel === 'ESTACION' && (
            <label className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all select-none ${
              nuevoSoloTI
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100/70'
            }`}>
              <input
                type="checkbox"
                checked={nuevoSoloTI}
                onChange={(e) => setNuevoSoloTI(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Lock className={`w-3.5 h-3.5 ${nuevoSoloTI ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>Solo visible para TI (Ocultar en Portal de Tickets)</span>
                </div>
                <p className={`text-[10px] mt-0.5 ${nuevoSoloTI ? 'text-slate-300' : 'text-slate-500'}`}>
                  No aparecerá en los desplegables del portal donde el personal registra sus tickets.
                </p>
              </div>
            </label>
          )}

          <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-[11px] text-indigo-900 flex items-start gap-2">
            <ArrowRightLeft className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <span>
              Este cambio se sincronizará automáticamente en el árbol, en los <strong>equipos del Inventario IT</strong> y en las <strong>sesiones</strong> vinculadas.
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{saving ? 'Actualizando...' : 'Guardar Cambios'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
