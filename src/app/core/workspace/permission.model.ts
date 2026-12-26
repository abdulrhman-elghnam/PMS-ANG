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
