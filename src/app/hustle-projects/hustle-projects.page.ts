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
import { addOutline, linkOutline, timeOutline, trashOutline } from 'ionicons/icons';
import { Data } from '../data';
import type { HustleProject, Priority, ProjectSortBy, ProjectStatus } from '../models';

@Component({
  selector: 'app-hustle-projects',
  templateUrl: './hustle-projects.page.html',
  styleUrls: ['./hustle-projects.page.scss'],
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
export class HustleProjectsPage {
  // form state
  nama = '';
  klien = '';
  deskripsi = '';
  fee: number | null = null;
  priority: Priority = 'sedang';
  category = '';
  tagsInput = '';

  // filter/search/sort state
  keyword = '';
  statusFilter: ProjectStatus | 'semua' = 'semua';
  categoryFilter: string | 'semua' = 'semua';
  tagFilter: string | 'semua' = 'semua';
  sortBy: ProjectSortBy = 'createdAt';

  attachmentDraft = new Map<string, { label: string; url: string }>();

  readonly statusLabels: Record<ProjectStatus, string> = {
    mulai: 'Dimulai',
    proses: 'Sedang Dikerjakan',
    selesai: 'Sudah Selesai',
    dibayar: 'Sudah Dibayar',
  };

  readonly statusColors: Record<ProjectStatus, string> = {
    mulai: 'medium',
    proses: 'warning',
    selesai: 'tertiary',
    dibayar: 'success',
  };

  readonly priorityColors: Record<Priority, string> = {
    tinggi: 'danger',
    sedang: 'warning',
    rendah: 'medium',
  };

  constructor(readonly data: Data) {
    addIcons({ addOutline, trashOutline, timeOutline, linkOutline });
  }

  get visibleProjects(): HustleProject[] {
    return this.data.filterAndSortProjects({
      keyword: this.keyword,
      status: this.statusFilter,
      category: this.categoryFilter,
      tag: this.tagFilter,
      sortBy: this.sortBy,
    });
  }

  addProject(): void {
    if (!this.nama.trim() || this.fee === null) return;
    this.data.addProject({
      nama: this.nama.trim(),
      klien: this.klien.trim(),
      deskripsi: this.deskripsi.trim(),
      fee: this.fee,
      priority: this.priority,
      category: this.category.trim(),
      tags: this.parseTags(this.tagsInput),
    });
    this.nama = '';
    this.klien = '';
    this.deskripsi = '';
    this.fee = null;
    this.priority = 'sedang';
    this.category = '';
    this.tagsInput = '';
  }

  private parseTags(raw: string): string[] {
    return [...new Set(raw.split(',').map((t) => t.trim()).filter(Boolean))];
  }

  onStatusChange(id: string, status: ProjectStatus): void {
    this.data.setProjectStatus(id, status);
  }

  addTime(id: string, minutes: number): void {
    this.data.addTimeToProject(id, minutes);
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
    this.data.addAttachmentToProject(id, { label: draft.label.trim() || draft.url.trim(), url: draft.url.trim() });
    this.attachmentDraft.set(id, { label: '', url: '' });
  }

  removeAttachment(projectId: string, attachmentId: string): void {
    this.data.removeAttachmentFromProject(projectId, attachmentId);
  }

  removeProject(id: string): void {
    this.data.deleteProject(id);
  }
}
