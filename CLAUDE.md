You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

## Project structure

`src/app` has four layers. A layer imports only from the ones above it in this list:

1. `core`: singletons for the whole app. `auth` (session, guard, interceptor), `config`, `http` (API client, `load`, live events), `language` (every text), `ui` (dialogs, messages, screen size), `workspace` (the current workspace and what the person may do in it).
2. `shared`: components, models and pure helpers that several features use. No server calls.
3. `features`: one folder per domain, called a slice.
4. `layout`: the shell around the pages, with the sidebar, the phone bar and the menus.

A slice has these parts. Leave out what it does not need:

| In the slice        | What it holds                                                                         |
| ------------------- | ------------------------------------------------------------------------------------- |
| `pages/`            | Components a route opens. They connect data and components, and never call the server |
| `components/`       | Smaller parts and dialogs of this slice                                               |
| `data-access/`      | Services with the API calls and the loaded state                                      |
| `models/`           | Types of the API's answers                                                            |
| `utils/`            | Pure functions                                                                        |
| `<slice>.routes.ts` | Its routes; `app.routes.ts` loads them lazily                                         |
| `index.ts`          | What other slices and the layout may use. A slice that shares nothing has none        |

- Between these parts, import with `@core/…`, `@shared/…`, `@layout/…` and `@features/<slice>`. Inside `core`, `shared`, `layout` or one slice, use relative paths. Never import past the `index.ts` of another slice, and never let two slices import each other.
- Only `core` and `data-access` use `Server`. A service with the data of one page is `@Service({ autoProvided: false })` and stands in the `providers` of that page, so every visit loads fresh data. A dialog gets it as its data: `this.dialogs.open(Invite, this.invitations)`.
- The file name tells the kind, the class name does not: `avatar.component.ts` has `Avatar`, `teams.service.ts` has `Teams`. Only pages differ: `teams.page.ts` has `TeamsPage`, as the default export. `ng generate` is set up for these names: `npx ng generate service features/teams/data-access/example`.

## Settings

`scripts/environment.mjs` reads `.env.development` and `.env.production` with dotenv and writes `src/generated`, which git ignores. `npm start`, `npm test`, `npm run watch` and `npm run build` call it first. `npx ng …` alone uses what was written last.

- The only setting is `API_URL`, the address of the server. The app reads it with `inject(API_URL)`, never from `src/generated` directly. Only what the script names reaches the app, so a new setting needs a place there and a line in both files.
- A real environment variable wins over the file, but only for the kind of command that runs: `API_URL=… npm run build` leaves the development settings alone.
- These values end up in the browser, and both files belong in git. Secrets go into the server's settings.

## Design system

The pages come from a Figma design. When you build from it, use the names below instead of copying its colors and pixel sizes.

### Colors, type and shared classes

All in `src/styles.css`. The `@theme` block holds the design's colors as CSS variables; Tailwind's own colors are switched off, so a class like `text-gray-500` does nothing.

| For       | Use                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------- |
| Text      | `ink`, `ink-2` (less important), `ink-3` (hints)                                                                       |
| Surfaces  | `board` (page), `panel` (cards, dialogs), `sunken` (hover, search), `pine` and `pine-2` (sidebar, with `on-pine`)      |
| Lines     | `line` (between things), `edge` (around inputs and buttons)                                                            |
| Meaning   | `brand` (main action, chosen), `amber` (due soon, limit reached), `red` (late, over the limit, delete), `green` (done) |
| On a tint | `brand-soft` with `brand-ink`, `red-soft` with `red-ink`                                                               |

The font is Rubik (`@fontsource-variable/rubik`): `text-sm` is the default, `text-xs` for notes, `text-base` for headings of a section, `text-xl` for the page. Spacing is Tailwind's 4 px scale.

What many places share is an `@utility` there: `btn` with `btn-primary`, `btn-secondary`, `btn-quiet`, `btn-danger`, `btn-large`, or `btn-icon` alone; `box` (input), `panel`, `page`, `menu`, `menu-item`, `tab`, `link`, `person-row`, `field-row`. Everything else is Tailwind classes in the template.

### Components

In `src/app/shared/components`, one file each, without a library or Storybook. Look there before drawing something new: `app-page-top`, `app-section`, `app-about`, `app-field`, `app-select`, `app-date-field`, `app-inline-text`, `app-notice`, `app-waiting`, `app-show-more`, `app-avatar`, `app-stage`, `app-priority-mark`, `app-due`, `app-task-card`, and for dialogs `Dialogs` with `Confirm`, `NameDialog` and `Add`.

```html
<app-section [heading]="text().access.teams">
  <button actions type="button" class="btn btn-secondary" (click)="addTeam()">
    <svg lucidePlus size="20"></svg>
    {{ text().access.addTeam }}
  </button>
  …
</app-section>
```

```ts
if (await this.dialogs.open(Confirm, { title, details, action, run: () => this.tasks.remove(card) })) …
```

### Icons and pictures

Icons are components from `@lucide/angular`, imported one by one: `LucideBell` is `<svg lucideBell size="20"></svg>`. Use 20 in buttons and headers, 18 and 16 in rows. An icon that points sideways needs `rtl:-scale-x-100`, and a button with only an icon needs an `aria-label`. There are no picture files except the favicon in `public`; profile pictures come from the server through `app-avatar`.

### Two languages and small screens

- No text in a template. Add it to `core/language/english.ts` and `core/language/arabic.ts`, and read it with `inject(Language).text`. Dates go through `Dates`.
- Arabic runs from right to left: use `ms-`, `pe-`, `start-`, `text-start`, never `ml-`, `pr-`, `left-`, `text-left`.
- Names that people typed can be in the other language. On one line: `<p class="one-line"><bdi>{{ name }}</bdi></p>`; longer texts get `dir="auto"`.
- `max-md:` is the phone. There the sidebar becomes `app-phone-bar`, the board shows one column, and a task fills the screen.
- `max-lg:` is the tablet, which keeps the sidebar and so has little room. Lists of tasks are cards there (`Screen.narrow`).
- A box that scrolls or cuts off its content (`overflow-x-auto`, `overflow-hidden`) also needs `relative`. Without it, `sr-only` texts inside make the whole page wider.
