import { BASE_URL, apiClientFetch as fetch, safeJsonResponse } from './http';
import { Ubicacion, CreateUbicacionDTO, UpdateUbicacionDTO } from '@/types';

export const getUbicacionesSedes = async (soloPublicas = false): Promise<string[]> => {
  const qs = soloPublicas ? '?soloPublicas=true' : '';
  const res = await fetch(`${BASE_URL}/ubicaciones/sedes${qs}`);
  if (!res.ok) throw new Error('Error al obtener sedes');
  return res.json();
};

export const getUbicacionesDepartamentos = async (sede: string, soloPublicas = false): Promise<string[]> => {
  const qs = new URLSearchParams({ sede });
  if (soloPublicas) qs.append('soloPublicas', 'true');
  const res = await fetch(`${BASE_URL}/ubicaciones/departamentos?${qs.toString()}`);
  if (!res.ok) throw new Error('Error al obtener departamentos');
  return res.json();
};

export const getUbicacionesAreas = async (sede: string, departamento: string, soloPublicas = false): Promise<string[]> => {
  const qs = new URLSearchParams({ sede, departamento });
  if (soloPublicas) qs.append('soloPublicas', 'true');
  const res = await fetch(`${BASE_URL}/ubicaciones/areas?${qs.toString()}`);
  if (!res.ok) throw new Error('Error al obtener areas');
  return res.json();
};

export const getUbicaciones = async (): Promise<Ubicacion[]> => {
  const res = await fetch(`${BASE_URL}/ubicaciones`);
  if (!res.ok) throw new Error('Error al obtener ubicaciones');
  return res.json();
};

export const crearUbicacion = async (data: CreateUbicacionDTO): Promise<Ubicacion> => {
  const res = await fetch(`${BASE_URL}/ubicaciones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Error al crear ubicacion');
  return res.json();
};

export const actualizarUbicacion = async (id: string, data: UpdateUbicacionDTO): Promise<Ubicacion> => {
  const res = await fetch(`${BASE_URL}/ubicaciones/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Error al actualizar ubicacion');
  return res.json();
};

export const renombrarGrupoUbicaciones = async (data: {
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
}): Promise<{
  success: boolean;
  ubicacionesActualizadas: number;
  activosActualizados: number;
  sesionesActualizadas: number;
}> => {
  const res = await fetch(`${BASE_URL}/ubicaciones/renombrar`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error al renombrar ubicación');
  }
  return safeJsonResponse(res);
};

export const eliminarUbicacion = async (id: string): Promise<any> => {
  const res = await fetch(`${BASE_URL}/ubicaciones/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Error al eliminar ubicacion');
  return safeJsonResponse(res);
};

export const eliminarGrupoUbicaciones = async (params: {
  sede: string;
  local?: string;
  departamento?: string;
}): Promise<{ success: boolean; deleted: number; message: string }> => {
  const qs = new URLSearchParams({ sede: params.sede });
  if (params.local) qs.append('local', params.local);
  if (params.departamento) qs.append('departamento', params.departamento);

  const res = await fetch(`${BASE_URL}/ubicaciones/grupo?${qs.toString()}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error al eliminar grupo de ubicaciones');
  }
  return safeJsonResponse(res);
};
