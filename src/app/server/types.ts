export interface Named {
  id: string;
  name: string;
}

export interface Person {
  id: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface Profile extends Person {
  email: string;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export const PERMISSIONS = [
  'workspace.manage',
  'member.manage',
  'team.manage',
  'project.create',
  'project.view',
  'project.manage',
  'task.create',
  'task.update',
  'task.delete',
  'comment.create',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export interface Workspace extends Named {
  slug: string;
  ownerId: string;
  role: Named;
  createdAt: string;
}

export interface WorkspaceDetails extends Workspace {
  permissions: Permission[];
}

export interface Member extends Person {
  email: string;
  role: Named;
  isOwner: boolean;
  joinedAt: string;
}

export interface Invitation {
  id: string;
  email: string;
  role: Named;
  invitedBy: Person | null;
  expiresAt: string;
  createdAt: string;
}

export interface SentInvitation extends Invitation {
  token: string;
  emailed: boolean;
}

export interface Role extends Named {
  isDefault: boolean;
  permissions: Permission[];
}

export interface PermissionInfo {
  key: Permission;
  description: string;
}

export interface Team extends Named {
  memberCount: number;
}

export interface TeamDetails extends Named {
  workspaceId: string;
  members: Person[];
}

export interface Project extends Named {
  workspaceId: string;
  key: string;
  description: string;
  archivedAt: string | null;
  createdAt: string;
}

export interface ProjectDetails extends Project {
  permissions: Permission[];
}

export interface GivenRole extends Named {
  source: 'workspace' | 'project' | 'team';
  teamId: string | null;
}

export interface Access {
  people: (Person & { roles: GivenRole[] })[];
  teams: (Named & { role: Named })[];
}

export const CATEGORIES = ['todo', 'in_progress', 'done'] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRIORITIES = ['none', 'low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface Card {
  id: string;
  projectId: string;
  columnId: string;
  number: number;
  key: string;
  title: string;
  priority: Priority;
  position: number;
  dueDate: string | null;
  version: number;
  completedAt: string | null;
  assignees: Person[];
}

export interface AssignedTask extends Card {
  project: Named;
  workspace: Named;
}

export interface Task extends Card {
  workspaceId: string;
  description: string;
  createdBy: Person | null;
  createdAt: string;
  updatedAt: string;
}

export interface ColumnInfo extends Named {
  projectId: string;
  category: Category;
  position: number;
  wipLimit: number | null;
}

export interface Column extends ColumnInfo {
  tasks: Card[];
}

export interface Board {
  columns: Column[];
}

export interface Comment {
  id: string;
  taskId: string;
  body: string;
  author: Person | null;
  createdAt: string;
  editedAt: string | null;
}

export interface Change {
  from: unknown;
  to: unknown;
}

export interface Entry {
  id: number;
  workspaceId: string;
  projectId: string | null;
  task: { id: string; key: string; title: string } | null;
  actor: Person | null;
  action: string;
  entityType: string;
  entityId: string;
  changes: Record<string, Change> | null;
  createdAt: string;
}

export interface Notification extends Entry {
  reason: 'assigned' | 'mentioned' | 'commented' | 'status_changed' | 'due_soon';
  readAt: string | null;
}

interface FromProject<Type extends string, Data> {
  type: Type;
  projectId: string;
  actorId: string;
  data: Data;
}

export type LiveEvent =
  | FromProject<
      'task.created' | 'task.updated' | 'task.moved' | 'task.assigned' | 'task.unassigned',
      Card
    >
  | FromProject<'task.deleted' | 'column.deleted' | 'project.deleted', { id: string }>
  | FromProject<'column.created' | 'column.updated', ColumnInfo>
  | FromProject<'comment.created' | 'comment.updated', Comment>
  | FromProject<'comment.deleted', { id: string; taskId: string }>
  | FromProject<'project.updated', Project>
  | { type: 'project.opened' | 'project.refused'; projectId: string }
  | { type: 'notification.created' }
  | { type: 'reconnected' };
