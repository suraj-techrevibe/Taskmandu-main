import type { FlattenMaps, Types } from 'mongoose';

/**
 * Represents the plain-object shape returned by `.lean()` / `.toObject()`
 * for a mongoose document type `T`.
 */
export type Lean<T> = FlattenMaps<T> & { _id: Types.ObjectId };
