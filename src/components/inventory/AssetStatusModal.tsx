import React, { useState, useEffect, useMemo } from 'react';
import {
  Wrench, X, Check, ShieldCheck, Trash2, Package, Building2, ArrowRight, RotateCcw
} from 'lucide-react';
import { getEstadoBadge } from './inventory.utils';

interface AssetStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  activo: any | null;
  onGuardarCambioEstado: (data: {
    nuevoEstado: string;
    observaciones: string;
    liberarCustodio?: boolean;
  }) => Promise<void>;
}

interface TransitionOption {
  id: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  activeRing: string;
  submitLabel: string;
  submitColor: string;
  noteLabel: string;
  notePlaceholder: string;
}

function getTransitionsForState(currentState: string): {
  title: string;
  subtitle: string;
  options: TransitionOption[];
} {
  const estado = (currentState || 'OPERATIVO').toUpperCase();

  if (estado === 'OPERATIVO') {
    return {
      title: 'Retirar Equipo / Reportar Falla',
      subtitle: 'Paso 1: El equipo pasa primero al Área de Sistemas para diagnóstico antes de decidir taller externo o baja.',
      options: [
        {
          id: 'REPARACION',
          label: 'Llevar al Área de Sistemas',
          desc: 'Presenta falla o requiere revisión técnica en Sistemas',
          icon: Wrench,
          color: 'text-amber-800 border-amber-300 bg-amber-50/80',
          activeRing: 'ring-2 ring-amber-500',
          submitLabel: 'Ingresar al Área de Sistemas',
          submitColor: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20',
          noteLabel: 'Falla reportada en sede / Motivo del retiro',
          notePlaceholder: 'Ej: No enciende, atasco de papel, pantalla azul, lentitud extrema...',
        },
        {
          id: 'DISPONIBLE',
          label: 'Devolver a Almacén TI',
          desc: 'Retirado sano de la sede, queda disponible en stock',
          icon: Package,
          color: 'text-blue-800 border-blue-300 bg-blue-50/80',
          activeRing: 'ring-2 ring-blue-500',
          submitLabel: 'Devolver a Almacén TI',
          submitColor: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
          noteLabel: 'Motivo de devolución a bodega',
          notePlaceholder: 'Ej: Cambio de usuario, cierre temporal de consultorio, renovación...',
        },
      ],
    };
  }

  if (estado === 'REPARACION') {
    return {
      title: 'Decisión Técnica (Área de Sistemas)',
      subtitle: 'Paso 2: Tras revisar el equipo en Sistemas, define si va a taller externo, chatarra o ya quedó reparado.',
      options: [
        {
          id: 'TALLER_EXTERNO',
          label: 'Enviar a Taller Externo',
          desc: 'Derivar a proveedor o servicio técnico especializado',
          icon: Building2,
          color: 'text-orange-800 border-orange-300 bg-orange-50/80',
          activeRing: 'ring-2 ring-orange-500',
          submitLabel: 'Derivar a Taller Externo',
          submitColor: 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/20',
          noteLabel: 'Diagnóstico y taller / proveedor de destino',
          notePlaceholder: 'Ej: Falla de cabezal / placa madre. Se deriva a servicio técnico Epson...',
        },
        {
          id: 'BAJA',
          label: 'Declarar Chatarra / Baja',
          desc: 'Inoperativo definitivo tras evaluación en Sistemas',
          icon: Trash2,
          color: 'text-rose-800 border-rose-300 bg-rose-50/80',
          activeRing: 'ring-2 ring-rose-500',
          submitLabel: 'Declarar Baja Definitiva',
          submitColor: 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20',
          noteLabel: 'Informe técnico de baja / descarte',
          notePlaceholder: 'Ej: Placa quemada sin repuesto viable, equipo obsoleto...',
        },
        {
          id: 'OPERATIVO',
          label: 'Reparado → Operativo',
          desc: 'Solucionado en Sistemas, listo para devolver a su sede',
          icon: ShieldCheck,
          color: 'text-emerald-800 border-emerald-300 bg-emerald-50/80',
          activeRing: 'ring-2 ring-emerald-500',
          submitLabel: 'Devolver a Operativo',
          submitColor: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
          noteLabel: 'Solución aplicada en Sistemas',
          notePlaceholder: 'Ej: Mantenimiento preventivo, limpieza de rodillos, formateo completo...',
        },
        {
          id: 'DISPONIBLE',
          label: 'Reparado → Almacén TI',
          desc: 'Solucionado y guardado en bodega disponible en stock',
          icon: Package,
          color: 'text-blue-800 border-blue-300 bg-blue-50/80',
          activeRing: 'ring-2 ring-blue-500',
          submitLabel: 'Guardar en Almacén TI',
          submitColor: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
          noteLabel: 'Trabajo realizado antes de ingresar a stock',
          notePlaceholder: 'Ej: Reparado y formateado, listo para nueva asignación...',
        },
      ],
    };
  }

  if (estado === 'TALLER_EXTERNO') {
    return {
      title: 'Retorno de Taller Externo',
      subtitle: 'Paso 3: Registra el resultado del servicio técnico externo.',
      options: [
        {
          id: 'OPERATIVO',
          label: 'Regresó Reparado (Operativo)',
          desc: 'Probado y listo para volver a su sede',
          icon: ShieldCheck,
          color: 'text-emerald-800 border-emerald-300 bg-emerald-50/80',
          activeRing: 'ring-2 ring-emerald-500',
          submitLabel: 'Confirmar y Poner Operativo',
          submitColor: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
          noteLabel: 'Trabajo realizado por el taller externo',
          notePlaceholder: 'Ej: Cambio de cabezal y pruebas de impresión conformes...',
        },
        {
          id: 'DISPONIBLE',
          label: 'Regresó Reparado (Almacén)',
          desc: 'Reparado por proveedor, queda en bodega TI',
          icon: Package,
          color: 'text-blue-800 border-blue-300 bg-blue-50/80',
          activeRing: 'ring-2 ring-blue-500',
          submitLabel: 'Ingresar a Almacén TI',
          submitColor: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
          noteLabel: 'Detalle de recepción desde proveedor',
          notePlaceholder: 'Ej: Equipo operativo devuelto por proveedor, pasa a stock...',
        },
        {
          id: 'REPARACION',
          label: 'Volver a Área de Sistemas',
          desc: 'Regresa a Sistemas para pruebas o reevaluación',
          icon: Wrench,
          color: 'text-amber-800 border-amber-300 bg-amber-50/80',
          activeRing: 'ring-2 ring-amber-500',
          submitLabel: 'Reingresar a Sistemas',
          submitColor: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20',
          noteLabel: 'Motivo de retorno a Sistemas',
          notePlaceholder: 'Ej: Pendiente configuración de red y pruebas en banco...',
        },
        {
          id: 'BAJA',
          label: 'Irreparable → Chatarra',
          desc: 'El taller externo confirmó pérdida total / baja',
          icon: Trash2,
          color: 'text-rose-800 border-rose-300 bg-rose-50/80',
          activeRing: 'ring-2 ring-rose-500',
          submitLabel: 'Declarar Baja Definitiva',
          submitColor: 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20',
          noteLabel: 'Informe técnico del proveedor',
          notePlaceholder: 'Ej: Costo de reparación supera valor del equipo / sin repuesto...',
        },
      ],
    };
  }

  if (estado === 'DISPONIBLE' || estado === 'ALMACEN') {
    return {
      title: 'Gestionar Equipo en Almacén TI',
      subtitle: 'Define el siguiente paso para este equipo en bodega.',
      options: [
        {
          id: 'REPARACION',
          label: 'Pasar a Área de Sistemas',
          desc: 'Revisión técnica, alistamiento o mantenimiento',
          icon: Wrench,
          color: 'text-amber-800 border-amber-300 bg-amber-50/80',
          activeRing: 'ring-2 ring-amber-500',
          submitLabel: 'Pasar a Área de Sistemas',
          submitColor: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20',
          noteLabel: 'Motivo de ingreso a Sistemas',
          notePlaceholder: 'Ej: Formateo, instalación de software clínico, revisión preventiva...',
        },
        {
          id: 'OPERATIVO',
          label: 'Activar como Operativo',
          desc: 'Marcar en servicio activo',
          icon: ShieldCheck,
          color: 'text-emerald-800 border-emerald-300 bg-emerald-50/80',
          activeRing: 'ring-2 ring-emerald-500',
          submitLabel: 'Marcar Operativo',
          submitColor: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
          noteLabel: 'Observaciones de activación',
          notePlaceholder: 'Ej: Entregado en funcionamiento al área...',
        },
        {
          id: 'BAJA',
          label: 'Declarar Chatarra / Baja',
          desc: 'Descarte por obsolescencia o daño en almacén',
          icon: Trash2,
          color: 'text-rose-800 border-rose-300 bg-rose-50/80',
          activeRing: 'ring-2 ring-rose-500',
          submitLabel: 'Declarar Baja Definitiva',
          submitColor: 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20',
          noteLabel: 'Motivo de baja desde almacén',
          notePlaceholder: 'Ej: Equipo obsoleto dado de baja en inventario...',
        },
      ],
    };
  }

  // BAJA o RESCATADO
  return {
    title: 'Reevaluar Equipo en Baja',
    subtitle: 'Si decides recuperar este equipo, reingrésalo primero al Área de Sistemas.',
    options: [
      {
        id: 'REPARACION',
        label: 'Reingresar al Área de Sistemas',
        desc: 'Sacar de chatarra para nueva evaluación técnica',
        icon: RotateCcw,
        color: 'text-amber-800 border-amber-300 bg-amber-50/80',
        activeRing: 'ring-2 ring-amber-500',
        submitLabel: 'Reingresar a Sistemas',
        submitColor: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20',
        noteLabel: 'Motivo de reevaluación',
        notePlaceholder: 'Ej: Se consiguió repuesto compatible para recuperación...',
      },
      {
        id: 'DISPONIBLE',
        label: 'Reintegrar a Almacén TI',
        desc: 'Disponible nuevamente en stock de bodega',
        icon: Package,
        color: 'text-blue-800 border-blue-300 bg-blue-50/80',
        activeRing: 'ring-2 ring-blue-500',
        submitLabel: 'Mover a Almacén TI',
        submitColor: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
        noteLabel: 'Observaciones de recuperación',
        notePlaceholder: 'Ej: Equipo recuperado y verificado para stock...',
      },
    ],
  };
}

export function AssetStatusModal({
  isOpen,
  onClose,
  activo,
  onGuardarCambioEstado,
}: AssetStatusModalProps) {
  const flow = useMemo(() => getTransitionsForState(activo?.estado || 'OPERATIVO'), [activo?.estado]);
  const [nuevoEstado, setNuevoEstado] = useState(flow.options[0]?.id || 'REPARACION');
  const [observaciones, setObservaciones] = useState('');
  const [liberarCustodio, setLiberarCustodio] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (activo && isOpen) {
      const nextFlow = getTransitionsForState(activo.estado || 'OPERATIVO');
      setNuevoEstado(nextFlow.options[0]?.id || 'REPARACION');
      setObservaciones('');
      setLiberarCustodio(false);
    }
  }, [activo, isOpen]);

  if (!isOpen || !activo) return null;

  const selectedOption = flow.options.find((o) => o.id === nuevoEstado) || flow.options[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!observaciones.trim()) return;
    setIsSaving(true);
    try {
      await onGuardarCambioEstado({
        nuevoEstado,
        observaciones: observaciones.trim(),
        liberarCustodio,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-slate-800 text-base sm:text-lg tracking-tight truncate">
                {flow.title}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Equipo: <span className="font-mono font-bold text-slate-800">{activo.codigo}</span> ({activo.tipo} {activo.marca} {activo.modelo})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          {/* Estado actual -> Guía del paso */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Estado actual:</span>
              {getEstadoBadge(activo.estado)}
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-slate-800">{selectedOption.label}</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {flow.subtitle}
            </p>
          </div>

          {/* Opciones válidas para este paso */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              ¿Qué acción deseas realizar ahora?
            </label>
            <div className={`grid grid-cols-1 ${flow.options.length > 1 ? 'sm:grid-cols-2' : ''} gap-2.5`}>
              {flow.options.map((opt) => {
                const isSelected = nuevoEstado === opt.id;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNuevoEstado(opt.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      isSelected ? `${opt.color} ${opt.activeRing} shadow-sm` : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-bold text-xs">{opt.label}</div>
                      <div className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opción de Liberar Custodio si el equipo tenía responsable */}
          {activo.responsable && (nuevoEstado === 'REPARACION' || nuevoEstado === 'TALLER_EXTERNO' || nuevoEstado === 'BAJA' || nuevoEstado === 'DISPONIBLE') && (
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-bold text-amber-950 block">Custodia en sede:</span>
                <span className="text-amber-800 text-[11px] truncate block">
                  Último responsable: <strong>{activo.responsable}</strong>
                </span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 text-xs shrink-0 select-none bg-white px-2.5 py-1.5 rounded-xl border border-amber-200 shadow-2xs hover:bg-amber-50 transition-colors">
                <input
                  type="checkbox"
                  checked={liberarCustodio}
                  onChange={(e) => setLiberarCustodio(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                />
                <span className="font-semibold text-slate-700">Desasignar formalmente</span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between gap-2">
              <span>{selectedOption.noteLabel}</span>
              <span className="text-[10px] font-normal text-slate-400 shrink-0">Se guarda en Trazabilidad</span>
            </label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder={selectedOption.notePlaceholder}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none transition-all resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || !observaciones.trim()}
              className={`px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed ${selectedOption.submitColor}`}
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : selectedOption.submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
