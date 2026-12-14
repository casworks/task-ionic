import { Injectable } from '@angular/core';
import { Data } from './data';

/**
 * Thin wrapper around the browser Notification API. Reminders are re-checked
 * on each app load/interval rather than scheduled server-side — good enough
 * for a local-first mini ERP with no backend.
 */
@Injectable({ providedIn: 'root' })
export class Notifications {
  private notifiedTaskIds = new Set<string>();
  private notifiedClassKeys = new Set<string>();

  constructor(private readonly data: Data) {}

  get isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  get permission(): NotificationPermission | 'unsupported' {
    return this.isSupported ? Notification.permission : 'unsupported';
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isSupported) return false;
    const result = await Notification.requestPermission();
    this.data.updateSettings({ notificationsEnabled: result === 'granted' });
    return result === 'granted';
  }

  /** Fires a browser notification for any upcoming deadline not yet notified this session. */
  checkAndNotify(): void {
    if (!this.isSupported || !this.data.settings().notificationsEnabled) return;
    if (Notification.permission !== 'granted') return;

    for (const task of this.data.upcomingDeadlines()) {
      if (this.notifiedTaskIds.has(task.id)) continue;
      this.notifiedTaskIds.add(task.id);
      new Notification(`Deadline mendekat: ${task.mataKuliah}`, {
        body: `Jatuh tempo ${new Date(task.deadline).toLocaleString('id-ID')}`,
        tag: task.id,
      });
    }

    const todayKey = new Date().toDateString();
    for (const cls of this.data.classesStartingSoonToday(30)) {
      const key = `${cls.id}-${todayKey}`;
      if (this.notifiedClassKeys.has(key)) continue;
      this.notifiedClassKeys.add(key);
      const roleLabel = cls.role === 'mengajar' ? 'Mengajar' : 'Belajar';
      new Notification(`${roleLabel} sebentar lagi: ${cls.subject}`, {
        body: `Mulai pukul ${cls.startTime}${cls.location ? ' • ' + cls.location : ''}`,
        tag: key,
      });
    }
  }
}
