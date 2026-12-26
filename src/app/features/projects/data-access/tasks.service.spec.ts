import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Messages } from '@core/ui/messages.service';
import type { Card } from '@shared/models/card.model';
import { board, card } from '../testing/test-data';
import { CurrentProject } from './current-project.service';
import { Tasks } from './tasks.service';

describe('Tasks', () => {
  let server: HttpTestingController;
  let tasks: Tasks;

  async function settle() {
    TestBed.tick();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
  }

  async function open(...cards: Card[]) {
    const current = { path: (rest = '') => `/projects/shop${rest}` };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        Tasks,
        { provide: CurrentProject, useValue: current },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    tasks = TestBed.inject(Tasks);
    await settle();
    server.expectOne('/projects/shop/board').flush(board(...cards));
    await settle();
  }

  it('shows changes at once and sends them one by one, with the newest version', async () => {
    const task = card(1, 'todo');
    await open(task);
    void tasks.edit(task, { title: 'New title' });
    void tasks.edit(task, { priority: 'high' });
    await settle();

    expect(tasks.cards()[0]).toMatchObject({ title: 'New title', priority: 'high' });
    const first = server.expectOne('/tasks/1');
    expect(first.request.body).toEqual({ title: 'New title', version: 1 });
    first.flush({ ...task, title: 'New title', version: 2 });
    await settle();

    expect(tasks.cards()[0]).toMatchObject({ title: 'New title', priority: 'high' });
    const second = server.expectOne('/tasks/1');
    expect(second.request.body).toEqual({ priority: 'high', version: 2 });
    second.flush({ ...task, title: 'New title', priority: 'high', version: 3 });
    await settle();
    expect(tasks.cards()[0]).toMatchObject({ priority: 'high', version: 3 });
  });

  it('takes a refused move back, says why and loads the board again', async () => {
    const task = card(1, 'todo');
    await open(task);
    void tasks.move(task, 'done', 1);
    await settle();
    expect(tasks.cards()[0].columnId).toBe('done');

    const refusal = { status: 409, statusText: 'Conflict' };
    server.expectOne('/tasks/1/move').flush({ message: 'Someone was faster.' }, refusal);
    await settle();

    expect(tasks.cards()[0].columnId).toBe('todo');
    expect(TestBed.inject(Messages).list()[0].text).toBe('Someone was faster.');
    server.expectOne('/projects/shop/board');
  });

  it('does not go back to an older version that arrives late', async () => {
    await open(card(1, 'todo', { version: 3 }));
    tasks.keep(card(1, 'done', { version: 2 }));

    expect(tasks.cards()[0]).toMatchObject({ columnId: 'todo', version: 3 });
  });
});
