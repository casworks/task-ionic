import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonProgressBar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { Data } from '../data';

@Component({
  selector: 'app-analytics',
  templateUrl: './analytics.page.html',
  styleUrls: ['./analytics.page.scss'],
  imports: [CommonModule, IonContent, IonHeader, IonItem, IonLabel, IonList, IonListHeader, IonProgressBar, IonTitle, IonToolbar],
})
export class AnalyticsPage {
  constructor(readonly data: Data) {}

  get taskCompletionRatio(): number {
    const total = this.data.tasksDone() + this.data.tasksNotDone();
    return total === 0 ? 0 : this.data.tasksDone() / total;
  }

  formatMonth(key: string): string {
    const [year, month] = key.split('-');
    const date = new Date(Number(year), Number(month) - 1);
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }

  formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}j ${m}m` : `${m}m`;
  }

  /** Width percentage for a simple horizontal bar, relative to the largest value in the list. */
  barWidth(value: number, all: { minutes: number }[]): number {
    const max = Math.max(1, ...all.map((a) => a.minutes));
    return Math.round((value / max) * 100);
  }
}
