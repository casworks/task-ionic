import { Component, effect } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { Data } from './data';
import { Notifications } from './notifications';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private readonly darkMediaQuery =
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  constructor(
    private readonly data: Data,
    private readonly notifications: Notifications,
  ) {
    effect(() => this.applyTheme(this.data.settings().theme));
    this.darkMediaQuery?.addEventListener('change', () => this.applyTheme(this.data.settings().theme));
    this.notifications.checkAndNotify();
  }

  private applyTheme(theme: 'light' | 'dark' | 'system'): void {
    const prefersDark = this.darkMediaQuery?.matches ?? false;
    const shouldUseDark = theme === 'dark' || (theme === 'system' && prefersDark);
    document.documentElement.classList.toggle('ion-palette-dark', shouldUseDark);
  }
}
