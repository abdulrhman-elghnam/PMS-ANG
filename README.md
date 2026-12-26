# Client

The app of the project management system, in Angular 22 with Tailwind CSS. It is in English and Arabic.

## While you work on it

This needs Node.js 22.22.3, 24.15 or 26, or a newer version of one of them.

```bash
npm install   # the first time
npm start
```

Open http://localhost:4200. The page reloads after every change. The server must be running too: `server/README.md` says how.

## Settings

`API_URL` is the address of the server. It stands in two files, which are read with [dotenv](https://github.com/motdotla/dotenv):

- `.env.development` for `npm start` and `npm test`
- `.env.production` for `npm run build`

After a change, run the command again. `ng serve` and `ng build` alone do not read these files.

Everybody who opens the app can read these values, so never put a password or a secret there.

Unlike the settings of the server, these files are in git and need no example files.

## Commands

| To                         | Run                         |
| -------------------------- | --------------------------- |
| run the tests once         | `npm test -- --watch=false` |
| build the app into `dist/` | `npm run build`             |
| check the formatting       | `npx prettier --check src`  |
| correct the formatting     | `npx prettier --write src`  |

Docker shows what `npm run build` made: see `server/README.md`.

## Where things are

| Folder             | Holds                                                               |
| ------------------ | ------------------------------------------------------------------- |
| `src/app/core`     | the session, requests to the server, live events and all texts      |
| `src/app/shared`   | components and helpers that several pages use                       |
| `src/app/features` | one folder for each part of the app, such as `projects` and `teams` |
| `src/app/layout`   | the frame around the pages, with the sidebar                        |

`CLAUDE.md` has the rules for the code and the design.
