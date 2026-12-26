import { CdkMenu, CdkMenuItem } from '@angular/cdk/menu';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideGlobe, LucideLogOut, LucideSettings } from '@lucide/angular';
import { Session } from '@core/auth/session.service';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';

@Component({
  selector: 'app-account-menu',
  imports: [CdkMenu, CdkMenuItem, LucideGlobe, LucideLogOut, LucideSettings, RouterLink],
  template: `
    <div class="menu my-1.5 w-55" cdkMenu [attr.aria-label]="language.text().nav.account">
      <a class="menu-item" routerLink="/profile" cdkMenuItem>
        <svg lucideSettings size="18" class="shrink-0 text-ink-2"></svg>
        {{ language.text().nav.profile }}
      </a>
      <button
        type="button"
        class="menu-item"
        cdkMenuItem
        [lang]="language.code() === 'ar' ? 'en' : 'ar'"
        (cdkMenuItemTriggered)="language.switch()"
      >
        <svg lucideGlobe size="18" class="shrink-0 text-ink-2"></svg>
        {{ language.text().otherLanguage }}
      </button>
      <button type="button" class="menu-item" cdkMenuItem (cdkMenuItemTriggered)="signOut()">
        <svg lucideLogOut size="18" class="shrink-0 text-ink-2 rtl:-scale-x-100"></svg>
        {{ language.text().nav.signOut }}
      </button>
    </div>
  `,
})
export class AccountMenu {
  private readonly messages = inject(Messages);
  private readonly session = inject(Session);
  protected readonly language = inject(Language);

  protected signOut() {
    void this.messages.attempt(() => this.session.signOut());
  }
}
