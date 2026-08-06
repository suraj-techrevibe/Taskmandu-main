import { apiDelete, apiGet, apiPatch, apiPost, unwrapItems } from './http';
import type { Department } from '../types';

export interface DepartmentDoc extends Omit<Department, 'id'> {
  _id: string;
}

export async function listDepartments(): Promise<Department[]> {
  const res = await apiGet<DepartmentDoc[]>(`/departments`);
  return unwrapItems<DepartmentDoc>(res).map((dept) => ({ ...dept, id: dept._id }));
}

export async function createDepartment(data: {
  name: string;
  description?: string;
  headEmployeeId?: string | null;
  isActive?: boolean;
}): Promise<Department> {
  const res = await apiPost<DepartmentDoc>(`/departments`, data);
  return { ...res, id: res._id };
}

export async function updateDepartment(
  id: string,
  data: { name?: string; description?: string; headEmployeeId?: string | null; isActive?: boolean },
): Promise<Department> {
  const res = await apiPatch<DepartmentDoc>(`/departments/${id}`, data);
  return { ...res, id: res._id };
}

export async function deleteDepartment(id: string): Promise<void> {
  await apiDelete(`/departments/${id}`);
}
