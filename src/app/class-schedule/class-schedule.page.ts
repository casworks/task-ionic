import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonItemSliding,
  IonItemOption,
  IonItemOptions,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, calendarOutline, trashOutline } from 'ionicons/icons';
import { Data } from '../data';
import { CLASS_COLORS } from '../models';
import type { ClassRole, ClassSchedule } from '../models';

const DAY_LABELS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jumat", 'Sabtu'];

@Component({
  selector: 'app-class-schedule',
  templateUrl: './class-schedule.page.html',
  styleUrls: ['./class-schedule.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonBadge,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonItemSliding,
    IonItemOption,
    IonItemOptions,
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonTextarea,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
})
export class ClassSchedulePage {
  readonly dayLabels = DAY_LABELS;
  readonly colors = CLASS_COLORS;

  subject = '';
  role: ClassRole = 'belajar';
  startDate = new Date().toISOString().slice(0, 10);
  totalMeetings = 14;
  startTime = '08:00';
  endTime = '09:30';
  location = '';
  notes = '';
  color = CLASS_COLORS[0];

  filterRole: ClassRole | 'semua' = 'semua';

  constructor(readonly data: Data) {
    addIcons({ addOutline, trashOutline, calendarOutline });
  }

  get visibleClasses(): ClassSchedule[] {
    const list =
      this.filterRole === 'semua' ? this.data.classes() : this.data.classes().filter((c) => c.role === this.filterRole);
    return [...list].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
  }

  /** Weekday derived live from the chosen first-meeting date, so it can never drift out of sync. */
  get derivedDayOfWeek(): number {
    return this.startDate ? new Date(this.startDate).getDay() : new Date().getDay();
  }

  dayLabel(dayOfWeek: number): string {
    return this.dayLabels[dayOfWeek] ?? '';
  }

  progressLabel(cls: ClassSchedule): string {
    const today = new Date();
    const n = this.data.meetingNumberOn(cls, today);
    if (n) return `Pertemuan ${n}/${cls.totalMeetings} (hari ini)`;
    const last = this.data.lastMeetingDate(cls);
    if (today > last) return `Selesai — ${cls.totalMeetings} pertemuan`;
    return `Mulai ${new Date(cls.startDate).toLocaleDateString('id-ID')}, total ${cls.totalMeetings} pertemuan`;
  }

  addClass(): void {
    if (!this.subject.trim() || !this.startTime || !this.endTime || !this.startDate || this.totalMeetings < 1) return;
    this.data.addClass({
      subject: this.subject.trim(),
      role: this.role,
      dayOfWeek: this.derivedDayOfWeek,
      startTime: this.startTime,
      endTime: this.endTime,
      location: this.location.trim(),
      color: this.color,
      notes: this.notes.trim(),
      startDate: this.startDate,
      totalMeetings: this.totalMeetings,
    });
    this.subject = '';
    this.location = '';
    this.notes = '';
  }

  toggleActive(cls: ClassSchedule, active: boolean): void {
    this.data.toggleClassActive(cls.id, active);
  }

  removeClass(id: string): void {
    this.data.deleteClass(id);
  }

  exportToCalendar(cls: ClassSchedule): void {
    const ics = this.data.buildIcsForClass(cls);
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cls.subject.replace(/\s+/g, '-')}-berulang.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
