import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonBadge,
  IonButton,
  IonChip,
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
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, calendarOutline, linkOutline, timeOutline, trashOutline } from 'ionicons/icons';
import { Data } from '../data';
import type { KuliahTask, Priority, SortBy, TaskStatus } from '../models';

@Component({
  selector: 'app-kuliah-tasks',
  templateUrl: './kuliah-tasks.page.html',
  styleUrls: ['./kuliah-tasks.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonBadge,
    IonButton,
    IonChip,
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
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
})
export class KuliahTasksPage {
  // form state
  mataKuliah = '';
  deskripsi = '';
  deadline = new Date().toISOString();
  priority: Priority = 'sedang';
  category = '';
  tagsInput = '';

  // filter/search/sort state
  keyword = '';
  statusFilter: TaskStatus | 'semua' = 'semua';
  categoryFilter: string | 'semua' = 'semua';
  tagFilter: string | 'semua' = 'semua';
  sortBy: SortBy = 'deadline';

  // per-item attachment draft
  attachmentDraft = new Map<string, { label: string; url: string }>();

  readonly statusLabels: Record<TaskStatus, string> = {
    belum: 'Belum Dikerjakan',
    proses: 'Sedang Dikerjakan',
    selesai: 'Sudah Selesai',
  };

  readonly statusColors: Record<TaskStatus, string> = {
    belum: 'medium',
    proses: 'warning',
    selesai: 'success',
  };

  readonly priorityColors: Record<Priority, string> = {
    tinggi: 'danger',
    sedang: 'warning',
    rendah: 'medium',
  };

  constructor(readonly data: Data) {
    addIcons({ addOutline, trashOutline, timeOutline, calendarOutline, linkOutline });
  }

  get visibleTasks(): KuliahTask[] {
    return this.data.filterAndSortTasks({
      keyword: this.keyword,
      status: this.statusFilter,
      category: this.categoryFilter,
      tag: this.tagFilter,
      sortBy: this.sortBy,
    });
  }

  isDueSoon(deadlineIso: string): boolean {
    const due = new Date(deadlineIso).getTime();
    return due - Date.now() <= 3 * 24 * 60 * 60 * 1000;
  }

  addTask(): void {
    if (!this.mataKuliah.trim() || !this.deadline) return;
    this.data.addTask({
      mataKuliah: this.mataKuliah.trim(),
      deskripsi: this.deskripsi.trim(),
      deadline: this.deadline,
      priority: this.priority,
      category: this.category.trim(),
      tags: this.parseTags(this.tagsInput),
    });
    this.mataKuliah = '';
    this.deskripsi = '';
    this.deadline = new Date().toISOString();
    this.priority = 'sedang';
    this.category = '';
    this.tagsInput = '';
  }

  private parseTags(raw: string): string[] {
    return [...new Set(raw.split(',').map((t) => t.trim()).filter(Boolean))];
  }

  onStatusChange(id: string, status: TaskStatus): void {
    this.data.setTaskStatus(id, status);
  }

  addTime(id: string, minutes: number): void {
    this.data.addTimeToTask(id, minutes);
  }

  formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}j ${m}m` : `${m}m`;
  }

  draftFor(id: string) {
    if (!this.attachmentDraft.has(id)) this.attachmentDraft.set(id, { label: '', url: '' });
    return this.attachmentDraft.get(id)!;
  }

  addAttachment(id: string): void {
    const draft = this.draftFor(id);
    if (!draft.url.trim()) return;
    this.data.addAttachmentToTask(id, { label: draft.label.trim() || draft.url.trim(), url: draft.url.trim() });
    this.attachmentDraft.set(id, { label: '', url: '' });
  }

  removeAttachment(taskId: string, attachmentId: string): void {
    this.data.removeAttachmentFromTask(taskId, attachmentId);
  }

  exportToCalendar(task: KuliahTask): void {
    const ics = this.data.buildIcsForTask(task);
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${task.mataKuliah.replace(/\s+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  removeTask(id: string): void {
    this.data.deleteTask(id);
  }
}
