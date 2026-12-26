import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app.component';
import { appConfig } from './app/app.config';
import { MessageList } from './app/layout/message-list.component';

bootstrapApplication(App, appConfig)
  .then((app) => app.bootstrap(MessageList))
  .catch((error: unknown) => console.error(error));
