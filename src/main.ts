import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { MessageList } from './app/message-list';

bootstrapApplication(App, appConfig)
  .then((app) => app.bootstrap(MessageList))
  .catch((error: unknown) => console.error(error));
