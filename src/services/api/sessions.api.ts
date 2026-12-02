import { BASE_URL, apiClientFetch as fetch, safeJsonResponse } from './http';
import { EstacionSesion, CreateEstacionSesionDTO, UpdateEstacionSesionDTO } from '@/types';

export const getSesiones = async (): Promise<EstacionSesion[]> => {
  const res = await fetch(`${BASE_URL}/sesiones`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error al obtener sesiones');
  }
  return res.json();
};

export const crearSesion = async (data: CreateEstacionSesionDTO): Promise<EstacionSesion> => {
  const res = await fetch(`${BASE_URL}/sesiones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error al crear sesión');
  }
  return res.json();
};

export const actualizarSesion = async (id: string, data: UpdateEstacionSesionDTO): Promise<EstacionSesion> => {
  const res = await fetch(`${BASE_URL}/sesiones/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error al actualizar sesión');
  }
  return res.json();
};

export const eliminarSesion = async (id: string): Promise<any> => {
  const res = await fetch(`${BASE_URL}/sesiones/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error al eliminar sesión');
  }
  return safeJsonResponse(res);
};
