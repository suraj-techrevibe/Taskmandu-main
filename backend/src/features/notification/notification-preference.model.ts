import { Schema, model, type InferSchemaType } from 'mongoose';

const notificationPreferenceSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    channels: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
    },
    types: {
      attendance: { type: Boolean, default: true },
      shift: { type: Boolean, default: true },
      task: { type: Boolean, default: true },
      hr: { type: Boolean, default: true },
      leave: { type: Boolean, default: true },
    },
    soundEnabled: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type NotificationPreference = InferSchemaType<typeof notificationPreferenceSchema>;

export const NotificationPreference = model('NotificationPreference', notificationPreferenceSchema);
