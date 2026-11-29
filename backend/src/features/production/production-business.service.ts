import { ProductionBusiness, type ProductionBusinessDoc } from './production-business.model';
import { ProductionDesign } from './production.model';
import { ApiError } from '../../utils/ApiError';
import type { Lean } from '../../types/lean';

export type BusinessWithCount = Lean<ProductionBusinessDoc> & { designCount: number };

export async function listBusinesses(): Promise<BusinessWithCount[]> {
  const businesses = await ProductionBusiness.find({ isActive: true }).sort({ name: 1 }).lean();
  const counts = await ProductionDesign.aggregate([
    { $match: { isArchived: { $ne: true } } },
    { $group: { _id: '$businessId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map<string, number>(counts.map((c: { _id: unknown; count: number }) => [String(c._id), c.count]));
  return businesses.map((b) => ({ ...b, designCount: countMap.get(String(b._id)) ?? 0 }));
}

export async function getBusinessName(id: unknown): Promise<string> {
  if (!id) return '';
  const business = await ProductionBusiness.findById(String(id)).lean();
  return business?.name ?? '';
}

export async function createBusiness(name: string, actorId: string) {
  const trimmed = name.trim();
  if (!trimmed) throw ApiError.badRequest('Business name is required');
  try {
    const business = await ProductionBusiness.create({ name: trimmed, createdBy: actorId });
    return business.toObject();
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      throw ApiError.conflict('A business with this name already exists');
    }
    throw err;
  }
}

export async function renameBusiness(id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) throw ApiError.badRequest('Business name is required');
  const existing = await ProductionBusiness.findById(id).lean();
  if (!existing) throw ApiError.notFound('Business not found');
  try {
    const updated = await ProductionBusiness.findByIdAndUpdate(id, { name: trimmed }, { new: true, runValidators: true }).lean();
    if (!updated) throw ApiError.notFound('Business not found');
    return updated;
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      throw ApiError.conflict('A business with this name already exists');
    }
    throw err;
  }
}

export async function deleteBusiness(id: string) {
  const existing = await ProductionBusiness.findById(id).lean();
  if (!existing) throw ApiError.notFound('Business not found');
  const designCount = await ProductionDesign.countDocuments({ businessId: id });
  if (designCount > 0) {
    throw ApiError.conflict(`Cannot delete "${existing.name}" — it still has ${designCount} design(s). Move or delete them first.`);
  }
  await ProductionBusiness.findByIdAndDelete(id);
}

export async function ensureSeededBusinesses(names: string[]): Promise<void> {
  for (const name of names) {
    await ProductionBusiness.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
  }
}
