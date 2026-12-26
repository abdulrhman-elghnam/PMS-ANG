import type { Project } from '@core/workspace/workspace.model';
import type { Card } from '@shared/models/card.model';
import type { ColumnInfo } from './board.model';
import type { Comment } from './comment.model';

interface FromProject<Type extends string, Data> {
  type: Type;
  projectId: string;
  actorId: string;
  data: Data;
}

export type ProjectEvent =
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
  | { type: 'reconnected' };
