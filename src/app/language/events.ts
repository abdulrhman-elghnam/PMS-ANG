import { Service, inject } from '@angular/core';
import { type Entry, type Notification, PRIORITIES, type Priority } from '../server/types';
import { Dates } from './dates';
import { Language } from './language';

export type NameOf = (id: string) => string | undefined;

@Service()
export class Events {
  private readonly dates = inject(Dates);
  private readonly language = inject(Language);

  told({ reason, changes }: Notification): string {
    const say = this.language.text().notifications;
    switch (reason) {
      case 'assigned':
        return say.assigned;
      case 'mentioned':
        return say.mentioned;
      case 'commented':
        return say.commented;
      case 'status_changed':
        return say.moved(name(changes?.['column']?.from), name(changes?.['column']?.to));
      case 'due_soon':
        return say.dueSoon;
    }
  }

  described(entry: Entry, nameOf: NameOf = () => undefined): string {
    const say = this.language.text().activity;
    const from = (field: string) => name(entry.changes?.[field]?.from);
    const to = (field: string) => name(entry.changes?.[field]?.to);
    const role = (value: unknown) => name(this.language.role(String(value)));
    const known = (other: string) => {
      const found = nameOf(entry.entityId);
      return found ? name(found) : other;
    };

    switch (entry.action) {
      case 'task.created':
        return say.taskCreated;
      case 'task.updated':
        return this.edits(entry, {
          title: () => say.taskRenamed,
          description: () => say.descriptionChanged,
          priority: (before, after) =>
            say.priorityChanged(this.priority(before), this.priority(after)),
          dueDate: (before, after) => this.dueDate(before, after),
        });
      case 'task.moved':
        return say.taskMoved(from('column'), to('column'));
      case 'task.deleted':
        return say.taskDeleted(from('title'));
      case 'task.assigned':
        return say.assigned(to('assignee'));
      case 'task.unassigned':
        return say.unassigned(from('assignee'));
      case 'comment.created':
        return say.commented;
      case 'comment.updated':
        return say.commentEdited;
      case 'comment.deleted':
        return say.commentDeleted;

      case 'column.created':
        return say.columnCreated(to('name'));
      case 'column.updated':
        return this.edits(entry, {
          name: () => say.columnRenamed(from('name'), to('name')),
          position: () => say.columnMoved(known(say.aColumn)),
          wipLimit: (before, after) => this.limit(known(say.aColumn), before, after),
        });
      case 'column.deleted':
        return say.columnDeleted(from('column'), to('column'));

      case 'project.created':
        return say.projectCreated(to('name'));
      case 'project.updated':
        return this.edits(entry, {
          name: () => say.projectRenamed(from('name'), to('name')),
          key: () => say.keyChanged(from('key'), to('key')),
          description: () => say.projectDescribed,
          archived: (_, after) => (after ? say.archived : say.broughtBack),
        });
      case 'project.deleted':
        return say.projectDeleted(from('name'));
      case 'project.member_set':
        return this.givenRole(entry, to('member'));
      case 'project.team_set':
        return this.givenRole(entry, say.theTeam(to('team')));
      case 'project.member_removed':
        return say.removedFromProject(from('member'));
      case 'project.team_removed':
        return say.removedFromProject(say.theTeam(from('team')));

      case 'workspace.created':
        return say.workspaceCreated(to('name'));
      case 'workspace.updated':
        return this.edits(entry, {
          name: () => say.workspaceRenamed(from('name'), to('name')),
          slug: () => say.slugChanged(from('slug'), to('slug')),
        });
      case 'workspace.transferred':
        return say.transferred(to('owner'));
      case 'member.invited':
        return say.invited(to('email'), role(entry.changes?.['role']?.to));
      case 'invitation.cancelled':
        return say.invitationCancelled(from('email'));
      case 'member.joined':
        return say.joined;
      case 'member.left':
        return say.left;
      case 'member.removed':
        return say.memberRemoved(from('member'));
      case 'member.role_changed':
        return this.givenRole(entry, to('member'));

      case 'role.created':
        return say.roleCreated(role(entry.changes?.['name']?.to));
      case 'role.updated':
        return this.edits(entry, {
          name: (before, after) => say.roleRenamed(role(before), role(after)),
          permissions: () => say.permissionsChanged(known(say.aRole)),
        });
      case 'role.deleted':
        return say.roleDeleted(role(entry.changes?.['name']?.from));

      case 'team.created':
        return say.teamCreated(to('name'));
      case 'team.updated':
        return say.teamRenamed(from('name'), to('name'));
      case 'team.deleted':
        return say.teamDeleted(from('name'));
      case 'team.member_added':
        return say.teamJoined(to('member'), known(say.aTeam));
      case 'team.member_removed':
        return say.teamLeft(from('member'), known(say.aTeam));

      default:
        return say.other;
    }
  }

  private edits(
    { changes }: Entry,
    texts: Record<string, (before: unknown, after: unknown) => string>,
  ): string {
    const { other, together } = this.language.text().activity;
    const said = Object.entries(changes ?? {}).map(
      ([field, { from, to }]) => texts[field]?.(from, to) ?? other,
    );
    return said.join(together) || other;
  }

  private givenRole({ changes }: Entry, who: string): string {
    const say = this.language.text().activity;
    const role = (value: unknown) => name(this.language.role(String(value)));
    const { from, to } = changes?.['role'] ?? {};
    return from ? say.roleChanged(who, role(from), role(to)) : say.roleGiven(who, role(to));
  }

  private priority(value: unknown): string {
    const known = PRIORITIES.find((priority): priority is Priority => priority === value);
    return this.language.text().priorities[known ?? 'none'];
  }

  private dueDate(before: unknown, after: unknown): string {
    const say = this.language.text().activity;
    if (!after) return say.dateRemoved;
    const day = this.dates.short(String(after));
    return before ? say.dateChanged(this.dates.short(String(before)), day) : say.dateSet(day);
  }

  private limit(column: string, before: unknown, after: unknown): string {
    const say = this.language.text().activity;
    if (!after) return say.limitRemoved(column);
    return before
      ? say.limitChanged(column, Number(before), Number(after))
      : say.limitSet(column, Number(after));
  }
}

function name(value: unknown): string {
  return `⁨${typeof value === 'string' ? value : ''}⁩`;
}
