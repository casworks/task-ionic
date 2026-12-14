export type TaskStatus = 'belum' | 'proses' | 'selesai';
export type Priority = 'rendah' | 'sedang' | 'tinggi';

export interface Attachment {
  id: string;
  label: string;
  url: string;
}

export interface KuliahTask {
  id: string;
  mataKuliah: string;
  deskripsi: string;
  deadline: string; // ISO date string
  status: TaskStatus;
  priority: Priority;
  category: string;
  tags: string[];
  timeSpentMinutes: number;
  attachments: Attachment[];
}

export type ProjectStatus = 'mulai' | 'proses' | 'selesai' | 'dibayar';

export interface HustleProject {
  id: string;
  nama: string;
  klien: string;
  deskripsi: string;
  fee: number;
  status: ProjectStatus;
  priority: Priority;
  category: string;
  tags: string[];
  timeSpentMinutes: number;
  attachments: Attachment[];
  createdAt: string; // ISO date string, used for monthly income grouping
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type DateFormat = 'short' | 'medium' | 'long';

export interface AppSettings {
  theme: ThemeMode;
  dateFormat: DateFormat;
  reminderDaysBefore: number;
  notificationsEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  dateFormat: 'medium',
  reminderDaysBefore: 3,
  notificationsEnabled: false,
};

export type SortBy = 'deadline' | 'priority' | 'mataKuliah' | 'status';
export type ProjectSortBy = 'createdAt' | 'priority' | 'fee' | 'nama';

/** A user can be a student for one subject and a teacher for another — track role per schedule entry. */
export type ClassRole = 'belajar' | 'mengajar';

export interface ClassSchedule {
  id: string;
  subject: string;
  role: ClassRole;
  dayOfWeek: number; // 0 = Minggu ... 6 = Sabtu
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  location: string; // ruangan, link meeting, dsb.
  color: string; // hex, dipakai di kalender
  active: boolean; // non-aktifkan tanpa menghapus riwayat
  notes: string;
  startDate: string; // ISO date (yyyy-mm-dd) pertemuan pertama — harus jatuh di dayOfWeek yang sama
  totalMeetings: number; // total pertemuan dalam satu semester/siklus; berulang berhenti setelah ini
}

export const CLASS_COLORS = ['#4c8dff', '#2dd36f', '#ffc409', '#eb445a', '#92949c', '#5260ff'];

/** A single occurrence rendered on the calendar — either a recurring class or a task deadline. */
export interface CalendarEvent {
  id: string;
  date: string; // ISO date (yyyy-mm-dd) this occurrence falls on
  title: string;
  subtitle: string;
  time?: string; // "HH:mm" for classes
  color: string;
  kind: 'belajar' | 'mengajar' | 'tugas';
  meetingNumber?: number; // pertemuan ke-berapa, untuk kind 'belajar'/'mengajar'
  totalMeetings?: number;
}
