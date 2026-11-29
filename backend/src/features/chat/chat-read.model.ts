import { Schema, model, type InferSchemaType } from 'mongoose';

const chatReadSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, ref: 'ChatGroup', required: true, index: true },
    userId: { type: String, required: true, index: true },
    lastReadAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true, versionKey: false },
);

chatReadSchema.index({ groupId: 1, userId: 1 }, { unique: true });

export type ChatRead = InferSchemaType<typeof chatReadSchema>;
export const ChatRead = model('ChatRead', chatReadSchema);
