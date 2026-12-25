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

In `src/app/parts`, one file each, without a library or Storybook. Look there before drawing something new: `app-page-top`, `app-section`, `app-about`, `app-field`, `app-select`, `app-date-field`, `app-inline-text`, `app-notice`, `app-waiting`, `app-show-more`, `app-avatar`, `app-stage`, `app-priority-mark`, `app-due`, `app-task-card`, `app-event-list`, and for dialogs `Dialogs` with `Confirm` and `Add`.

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

- No text in a template. Add it to `language/english.ts` and `language/arabic.ts`, and read it with `inject(Language).text`. Dates go through `Dates`.
- Arabic runs from right to left: use `ms-`, `pe-`, `start-`, `text-start`, never `ml-`, `pr-`, `left-`, `text-left`.
- Names that people typed can be in the other language. On one line: `<p class="one-line"><bdi>{{ name }}</bdi></p>`; longer texts get `dir="auto"`.
- `max-md:` is the phone. There the sidebar becomes `app-phone-bar`, the board shows one column, and a task fills the screen.
