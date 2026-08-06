import { Schema, model, type InferSchemaType } from 'mongoose';
import {
  PROJECT_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  VARIABLE_TYPES,
  type ProjectStatus,
  type TaskPriority,
  type TaskStatus,
  type VariableType,
} from '../../types';

const documentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    size: { type: String, trim: true, default: '' },
    uploadedBy: { type: String, trim: true, default: '' },
    uploadedAt: { type: Date, default: null },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    filePath: { type: String, trim: true, default: '' },
    mimeType: { type: String, trim: true, default: '' },
  },
  { _id: true },
);

const sharedVariableSchema = new Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 200 },
    value: { type: String, trim: true, maxlength: 5000, default: '' },
    isSecret: { type: Boolean, default: false },
    type: { type: String, enum: VARIABLE_TYPES, default: 'Environment' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    updatedBy: { type: String, trim: true, default: '' },
    updatedAt: { type: Date, default: null },
  },
  { _id: true },
);

const attachmentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    size: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

const commentSchema = new Schema(
  {
    authorId: { type: String, required: true },
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, trim: true, default: '' },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const projectTaskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    assignedToId: { type: String, required: true, index: true },
    assignedByName: { type: String, trim: true, default: '' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'Medium' },
    dueDate: { type: String, required: true },
    estimatedHours: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: TASK_STATUSES, default: 'Assigned' },
    attachments: { type: [attachmentSchema], default: [] },
    tags: { type: [String], default: [] },
    comments: { type: [commentSchema], default: [] },
  },
  { _id: true },
);

const projectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    status: { type: String, enum: PROJECT_STATUSES, default: 'Planning', index: true },
    manager: { type: String, trim: true, maxlength: 100, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    color: { type: String, trim: true, maxlength: 200, default: '' },
    documents: { type: [documentSchema], default: [] },
    sharedVariables: { type: [sharedVariableSchema], default: [] },
    tasks: { type: [projectTaskSchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

projectSchema.index({ name: 'text', description: 'text' });

export type Project = InferSchemaType<typeof projectSchema> & {
  status: ProjectStatus;
};

export type ProjectTask = InferSchemaType<typeof projectTaskSchema> & {
  priority: TaskPriority;
  status: TaskStatus;
};

export type ProjectVariable = InferSchemaType<typeof sharedVariableSchema> & {
  type: VariableType;
};

export const Project = model('Project', projectSchema);
