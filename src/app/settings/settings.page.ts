import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonList,
  IonListHeader,
  IonNote,
  IonRange,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { Data } from '../data';
import { Notifications } from '../notifications';
import type { DateFormat, ThemeMode } from '../models';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonItem,
    IonList,
    IonListHeader,
    IonNote,
    IonRange,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
})
export class SettingsPage {
  constructor(
    readonly data: Data,
    readonly notifications: Notifications,
  ) {}

  setTheme(theme: ThemeMode): void {
    this.data.updateSettings({ theme });
  }

  setDateFormat(dateFormat: DateFormat): void {
    this.data.updateSettings({ dateFormat });
  }

  setReminderDays(days: number | { lower: number; upper: number }): void {
    if (typeof days === 'number') this.data.updateSettings({ reminderDaysBefore: days });
  }

  async onNotificationsToggle(enabled: boolean): Promise<void> {
    if (enabled) {
      const granted = await this.notifications.requestPermission();
      if (!granted) this.data.updateSettings({ notificationsEnabled: false });
    } else {
      this.data.updateSettings({ notificationsEnabled: false });
    }
  }
}
