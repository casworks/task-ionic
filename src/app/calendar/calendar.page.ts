import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline, todayOutline } from 'ionicons/icons';
import { Data } from '../data';
import type { CalendarEvent } from '../models';

interface DayCell {
  date: Date;
  inCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}

const WEEKDAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MAX_VISIBLE_PER_DAY = 3;

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.page.html',
  styleUrls: ['./calendar.page.scss'],
  imports: [CommonModule, IonButton, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonTitle, IonToolbar],
})
export class CalendarPage {
  readonly weekdayLabels = WEEKDAY_LABELS;
  readonly maxVisible = MAX_VISIBLE_PER_DAY;

  private readonly viewMonthSignal = signal(this.startOfMonth(new Date()));
  readonly selectedDate = signal(new Date());

  constructor(readonly data: Data) {
    addIcons({ chevronBackOutline, chevronForwardOutline, todayOutline });
  }

  readonly monthLabel = computed(() =>
    this.viewMonthSignal().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
  );

  readonly weeks = computed(() => {
    // recompute whenever underlying data changes too, by reading data signals here
    this.data.classes();
    this.data.tasks();

    const month = this.viewMonthSignal();
    const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const gridStart = new Date(firstOfMonth);
    gridStart.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());

    const today = new Date();
    const cells: DayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + i);
      cells.push({
        date,
        inCurrentMonth: date.getMonth() === month.getMonth(),
        isToday: isSameDay(date, today),
        events: this.data.eventsForDate(date),
      });
    }

    const weeks: DayCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
  });

  readonly selectedDayEvents = computed(() => this.data.eventsForDate(this.selectedDate()));

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  prevMonth(): void {
    const m = this.viewMonthSignal();
    this.viewMonthSignal.set(new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }

  nextMonth(): void {
    const m = this.viewMonthSignal();
    this.viewMonthSignal.set(new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }

  goToday(): void {
    const today = new Date();
    this.viewMonthSignal.set(this.startOfMonth(today));
    this.selectedDate.set(today);
  }

  selectDay(cell: DayCell): void {
    this.selectedDate.set(cell.date);
    if (!cell.inCurrentMonth) this.viewMonthSignal.set(this.startOfMonth(cell.date));
  }

  isSelected(cell: DayCell): boolean {
    return isSameDay(cell.date, this.selectedDate());
  }

  formatSelectedDate(): string {
    return this.selectedDate().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
