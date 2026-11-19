import type { ProjectDoc } from '../../services/project';
import type { Project } from './projectTypes';

export function toLocalProject(doc: ProjectDoc): Project {
  return {
    id: doc._id,
    name: doc.name,
    description: doc.description,
    status: doc.status,
    manager: doc.manager,
    startDate: doc.startDate ?? '',
    endDate: doc.endDate ?? '',
    color: doc.color,
    documents: (doc.documents ?? []).map((d) => ({
      id: d._id,
      name: d.name,
      size: d.size,
      uploadedBy: d.uploadedBy,
      uploadedAt: d.uploadedAt ?? '',
      description: d.description,
      filePath: d.filePath,
      mimeType: d.mimeType,
    })),
    sharedVariables: (doc.sharedVariables ?? []).map((v) => ({
      id: v._id,
      key: v.key,
      value: v.value,
      isSecret: v.isSecret,
      type: v.type,
      description: v.description,
      updatedBy: v.updatedBy,
      updatedAt: v.updatedAt ?? '',
    })),
    tasks: (doc.tasks ?? []).map((task) => ({
      ...task,
      assignedToId: Array.isArray(task.assignedToId) ? task.assignedToId : task.assignedToId ? [task.assignedToId] : [],
      subTasks: (task.subTasks ?? []).map((subTask) => ({
        ...subTask,
        id: subTask.id ?? (subTask as typeof subTask & { _id?: string })._id ?? '',
        assignedToId: Array.isArray(subTask.assignedToId) ? subTask.assignedToId : subTask.assignedToId ? [subTask.assignedToId] : [],
        title: subTask.title ?? '',
        assignedByName: subTask.assignedByName ?? '',
        status: subTask.status ?? 'Assigned',
        completedAt: subTask.completedAt ?? null,
        comments: subTask.comments ?? [],
      })),
    })),
    members: (doc.members ?? []).map((member) => ({
      id: member._id ?? member.userId,
      userId: member.userId ?? '',
      name: member.name ?? '',
      email: member.email ?? '',
      role: member.role ?? 'member',
      joinedAt: member.joinedAt ?? '',
    })),
  };
}
