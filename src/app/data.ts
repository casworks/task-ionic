import { Injectable, computed, signal } from '@angular/core';
import type {
  AppSettings,
  Attachment,
  CalendarEvent,
  ClassSchedule,
  HustleProject,
  KuliahTask,
  Priority,
  ProjectStatus,
  TaskStatus,
} from './models';
import { DEFAULT_SETTINGS } from './models';

const TASKS_KEY = 'erp-tasks.kuliah-tasks';
const PROJECTS_KEY = 'erp-tasks.hustle-projects';
const SETTINGS_KEY = 'erp-tasks.settings';
const CLASSES_KEY = 'erp-tasks.class-schedules';

function loadFromStorage<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors (e.g. private mode, quota)
  }
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Priority rank used for sorting — higher number sorts first. */
const PRIORITY_RANK: Record<Priority, number> = { tinggi: 3, sedang: 2, rendah: 1 };

function matchesKeyword(haystacks: (string | undefined)[], keyword: string): boolean {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return true;
  return haystacks.some((h) => h?.toLowerCase().includes(needle));
}

@Injectable({ providedIn: 'root' })
export class Data {
  private readonly tasksSignal = signal<KuliahTask[]>(loadFromStorage<KuliahTask>(TASKS_KEY));
  private readonly projectsSignal = signal<HustleProject[]>(loadFromStorage<HustleProject>(PROJECTS_KEY));
  private readonly settingsSignal = signal<AppSettings>(loadSettings());
  private readonly classesSignal = signal<ClassSchedule[]>(loadFromStorage<ClassSchedule>(CLASSES_KEY));

  readonly tasks = this.tasksSignal.asReadonly();
  readonly projects = this.projectsSignal.asReadonly();
  readonly settings = this.settingsSignal.asReadonly();
  readonly classes = this.classesSignal.asReadonly();

  // ----- Settings -----

  updateSettings(patch: Partial<AppSettings>): void {
    this.settingsSignal.update((s) => ({ ...s, ...patch }));
    saveToStorage(SETTINGS_KEY, this.settingsSignal());
  }

  // ----- Kuliah Tasks -----

  addTask(task: {
    mataKuliah: string;
    deskripsi: string;
    deadline: string;
    priority: Priority;
    category: string;
    tags: string[];
  }): void {
    const newTask: KuliahTask = {
      ...task,
      id: uid(),
      status: 'belum',
      timeSpentMinutes: 0,
      attachments: [],
    };
    this.tasksSignal.update((tasks) => [...tasks, newTask]);
    this.persistTasks();
  }

  setTaskStatus(id: string, status: TaskStatus): void {
    this.tasksSignal.update((tasks) => tasks.map((t) => (t.id === id ? { ...t, status } : t)));
    this.persistTasks();
  }

  addTimeToTask(id: string, minutes: number): void {
    this.tasksSignal.update((tasks) =>
      tasks.map((t) => (t.id === id ? { ...t, timeSpentMinutes: Math.max(0, t.timeSpentMinutes + minutes) } : t)),
    );
    this.persistTasks();
  }

  addAttachmentToTask(id: string, attachment: Omit<Attachment, 'id'>): void {
    this.tasksSignal.update((tasks) =>
      tasks.map((t) => (t.id === id ? { ...t, attachments: [...t.attachments, { ...attachment, id: uid() }] } : t)),
    );
    this.persistTasks();
  }

  removeAttachmentFromTask(id: string, attachmentId: string): void {
    this.tasksSignal.update((tasks) =>
      tasks.map((t) =>
        t.id === id ? { ...t, attachments: t.attachments.filter((a) => a.id !== attachmentId) } : t,
      ),
    );
    this.persistTasks();
  }

  deleteTask(id: string): void {
    this.tasksSignal.update((tasks) => tasks.filter((t) => t.id !== id));
    this.persistTasks();
  }

  private persistTasks(): void {
    saveToStorage(TASKS_KEY, this.tasksSignal());
  }

  readonly taskCategories = computed(() => this.uniqueSorted(this.tasks().map((t) => t.category)));
  readonly taskTags = computed(() => this.uniqueSorted(this.tasks().flatMap((t) => t.tags)));

  filterAndSortTasks(options: {
    keyword?: string;
    status?: TaskStatus | 'semua';
    category?: string | 'semua';
    tag?: string | 'semua';
    sortBy?: 'deadline' | 'priority' | 'mataKuliah' | 'status';
  }): KuliahTask[] {
    const { keyword = '', status = 'semua', category = 'semua', tag = 'semua', sortBy = 'deadline' } = options;
    let result = this.tasks().filter((t) => {
      if (status !== 'semua' && t.status !== status) return false;
      if (category !== 'semua' && t.category !== category) return false;
      if (tag !== 'semua' && !t.tags.includes(tag)) return false;
      return matchesKeyword([t.mataKuliah, t.deskripsi, t.category, ...t.tags], keyword);
    });
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        case 'mataKuliah':
          return a.mataKuliah.localeCompare(b.mataKuliah);
        case 'status':
          return a.status.localeCompare(b.status);
        default:
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
    });
    return result;
  }

  // ----- Hustle Projects -----

  addProject(project: {
    nama: string;
    klien: string;
    deskripsi: string;
    fee: number;
    priority: Priority;
    category: string;
    tags: string[];
  }): void {
    const newProject: HustleProject = {
      ...project,
      id: uid(),
      status: 'mulai',
      timeSpentMinutes: 0,
      attachments: [],
      createdAt: new Date().toISOString(),
    };
    this.projectsSignal.update((projects) => [...projects, newProject]);
    this.persistProjects();
  }

  setProjectStatus(id: string, status: ProjectStatus): void {
    this.projectsSignal.update((projects) => projects.map((p) => (p.id === id ? { ...p, status } : p)));
    this.persistProjects();
  }

  addTimeToProject(id: string, minutes: number): void {
    this.projectsSignal.update((projects) =>
      projects.map((p) => (p.id === id ? { ...p, timeSpentMinutes: Math.max(0, p.timeSpentMinutes + minutes) } : p)),
    );
    this.persistProjects();
  }

  addAttachmentToProject(id: string, attachment: Omit<Attachment, 'id'>): void {
    this.projectsSignal.update((projects) =>
      projects.map((p) =>
        p.id === id ? { ...p, attachments: [...p.attachments, { ...attachment, id: uid() }] } : p,
      ),
    );
    this.persistProjects();
  }

  removeAttachmentFromProject(id: string, attachmentId: string): void {
    this.projectsSignal.update((projects) =>
      projects.map((p) =>
        p.id === id ? { ...p, attachments: p.attachments.filter((a) => a.id !== attachmentId) } : p,
      ),
    );
    this.persistProjects();
  }

  deleteProject(id: string): void {
    this.projectsSignal.update((projects) => projects.filter((p) => p.id !== id));
    this.persistProjects();
  }

  private persistProjects(): void {
    saveToStorage(PROJECTS_KEY, this.projectsSignal());
  }

  readonly projectCategories = computed(() => this.uniqueSorted(this.projects().map((p) => p.category)));
  readonly projectTags = computed(() => this.uniqueSorted(this.projects().flatMap((p) => p.tags)));

  filterAndSortProjects(options: {
    keyword?: string;
    status?: ProjectStatus | 'semua';
    category?: string | 'semua';
    tag?: string | 'semua';
    sortBy?: 'createdAt' | 'priority' | 'fee' | 'nama';
  }): HustleProject[] {
    const { keyword = '', status = 'semua', category = 'semua', tag = 'semua', sortBy = 'createdAt' } = options;
    let result = this.projects().filter((p) => {
      if (status !== 'semua' && p.status !== status) return false;
      if (category !== 'semua' && p.category !== category) return false;
      if (tag !== 'semua' && !p.tags.includes(tag)) return false;
      return matchesKeyword([p.nama, p.klien, p.deskripsi, p.category, ...p.tags], keyword);
    });
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        case 'fee':
          return b.fee - a.fee;
        case 'nama':
          return a.nama.localeCompare(b.nama);
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    return result;
  }

  // ----- Analytics -----

  readonly totalIncome = computed(() =>
    this.projects()
      .filter((p) => p.status === 'dibayar')
      .reduce((sum, p) => sum + p.fee, 0),
  );

  readonly tasksDone = computed(() => this.tasks().filter((t) => t.status === 'selesai').length);
  readonly tasksNotDone = computed(() => this.tasks().filter((t) => t.status !== 'selesai').length);

  readonly incomeByMonth = computed(() => {
    const map = new Map<string, number>();
    for (const p of this.projects()) {
      if (p.status !== 'dibayar') continue;
      const d = new Date(p.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, (map.get(key) ?? 0) + p.fee);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  });

  /** Mata kuliah / project names ranked by minutes logged (falls back to item count). */
  readonly busiestMataKuliah = computed(() => this.rankByTime(this.tasks(), (t) => t.mataKuliah));
  readonly busiestProject = computed(() => this.rankByTime(this.projects(), (p) => p.nama));

  readonly totalTimeSpentTasksMinutes = computed(() =>
    this.tasks().reduce((sum, t) => sum + t.timeSpentMinutes, 0),
  );
  readonly totalTimeSpentProjectsMinutes = computed(() =>
    this.projects().reduce((sum, p) => sum + p.timeSpentMinutes, 0),
  );

  private rankByTime<T extends { timeSpentMinutes: number }>(
    items: T[],
    nameOf: (item: T) => string,
  ): { name: string; minutes: number; count: number }[] {
    const map = new Map<string, { minutes: number; count: number }>();
    for (const item of items) {
      const name = nameOf(item);
      const entry = map.get(name) ?? { minutes: 0, count: 0 };
      entry.minutes += item.timeSpentMinutes;
      entry.count += 1;
      map.set(name, entry);
    }
    return [...map.entries()]
      .map(([name, { minutes, count }]) => ({ name, minutes, count }))
      .sort((a, b) => b.minutes - a.minutes || b.count - a.count);
  }

  private uniqueSorted(values: string[]): string[] {
    return [...new Set(values.map((v) => v.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }

  /** Tasks due within the configured reminder window (and not yet done) — used for reminders/notifications. */
  upcomingDeadlines(days = this.settingsSignal().reminderDaysBefore): KuliahTask[] {
    const now = Date.now();
    const horizon = now + days * 24 * 60 * 60 * 1000;
    return this.tasks()
      .filter((t) => t.status !== 'selesai')
      .filter((t) => {
        const due = new Date(t.deadline).getTime();
        return due <= horizon;
      })
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }

  /** Builds a minimal .ics calendar file content for a single task deadline. */
  buildIcsForTask(task: KuliahTask): string {
    const dt = new Date(task.deadline);
    const stamp = dt.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const escape = (s: string) => s.replace(/[\n,;]/g, ' ');
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ERP Tugas//ID',
      'BEGIN:VEVENT',
      `UID:${task.id}@erp-tasks`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${stamp}`,
      `SUMMARY:${escape(task.mataKuliah)}`,
      `DESCRIPTION:${escape(task.deskripsi)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }

  // ----- Jadwal Kelas (Belajar & Mengajar, berulang mingguan) -----

  addClass(input: {
    subject: string;
    role: 'belajar' | 'mengajar';
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    location: string;
    color: string;
    notes: string;
    startDate: string;
    totalMeetings: number;
  }): void {
    const newClass: ClassSchedule = { ...input, id: uid(), active: true };
    this.classesSignal.update((classes) => [...classes, newClass]);
    this.persistClasses();
  }

  updateClass(id: string, patch: Partial<Omit<ClassSchedule, 'id'>>): void {
    this.classesSignal.update((classes) => classes.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    this.persistClasses();
  }

  toggleClassActive(id: string, active: boolean): void {
    this.updateClass(id, { active });
  }

  deleteClass(id: string): void {
    this.classesSignal.update((classes) => classes.filter((c) => c.id !== id));
    this.persistClasses();
  }

  private persistClasses(): void {
    saveToStorage(CLASSES_KEY, this.classesSignal());
  }

  readonly belajarClasses = computed(() => this.classes().filter((c) => c.role === 'belajar'));
  readonly mengajarClasses = computed(() => this.classes().filter((c) => c.role === 'mengajar'));

  /**
   * Which meeting number (1-based) a class falls on for a given date, or null if that date is
   * before the first meeting, after the last meeting, or simply not on the class's weekday.
   */
  meetingNumberOn(cls: ClassSchedule, date: Date): number | null {
    if (date.getDay() !== cls.dayOfWeek) return null;
    const start = startOfDay(new Date(cls.startDate));
    const target = startOfDay(date);
    const diffWeeks = Math.round((target.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000));
    if (diffWeeks < 0 || diffWeeks >= cls.totalMeetings) return null;
    // guard against a startDate that doesn't actually land on dayOfWeek
    if (start.getDay() !== cls.dayOfWeek) return null;
    return diffWeeks + 1;
  }

  /** The date of the very last (totalMeetings-th) meeting for a class. */
  lastMeetingDate(cls: ClassSchedule): Date {
    const start = new Date(cls.startDate);
    const end = new Date(start);
    end.setDate(start.getDate() + (cls.totalMeetings - 1) * 7);
    return end;
  }

  /** All active recurring classes that have a meeting on the given date, sorted by start time. */
  classesOnDate(date: Date): ClassSchedule[] {
    return this.classes()
      .filter((c) => c.active && this.meetingNumberOn(c, date) !== null)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  /** Classes starting today within `minutesAhead` minutes from now — used for reminders. */
  classesStartingSoonToday(minutesAhead = 30): ClassSchedule[] {
    const now = new Date();
    const todaysClasses = this.classesOnDate(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return todaysClasses.filter((c) => {
      const [h, m] = c.startTime.split(':').map(Number);
      const startMinutes = h * 60 + m;
      return startMinutes >= nowMinutes && startMinutes - nowMinutes <= minutesAhead;
    });
  }

  /** Builds the calendar events (recurring classes + task deadlines) that fall on one specific date. */
  eventsForDate(date: Date): CalendarEvent[] {
    const dateKey = toDateKey(date);
    const classEvents: CalendarEvent[] = this.classesOnDate(date).map((c) => {
      const meetingNumber = this.meetingNumberOn(c, date) ?? undefined;
      return {
        id: `class-${c.id}-${dateKey}`,
        date: dateKey,
        title: c.subject,
        subtitle: `${c.role === 'mengajar' ? 'Mengajar' : 'Belajar'} • Pertemuan ${meetingNumber}/${c.totalMeetings}${c.location ? ' • ' + c.location : ''}`,
        time: c.startTime,
        color: c.color,
        kind: c.role,
        meetingNumber,
        totalMeetings: c.totalMeetings,
      };
    });
    const taskEvents: CalendarEvent[] = this.tasks()
      .filter((t) => toDateKey(new Date(t.deadline)) === dateKey)
      .map((t) => ({
        id: `task-${t.id}`,
        date: dateKey,
        title: t.mataKuliah,
        subtitle: `Deadline tugas${t.status === 'selesai' ? ' (selesai)' : ''}`,
        time: new Date(t.deadline).toTimeString().slice(0, 5),
        color: t.status === 'selesai' ? '#2dd36f' : '#eb445a',
        kind: 'tugas' as const,
      }));
    return [...classEvents, ...taskEvents].sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  }

  /**
   * Builds a minimal .ics file for one recurring class, bounded to its `totalMeetings` via
   * RRULE COUNT so the series stops exactly at the last meeting instead of repeating forever.
   */
  buildIcsForClass(cls: ClassSchedule): string {
    const now = new Date();
    const first = new Date(cls.startDate);
    const [sh, sm] = cls.startTime.split(':').map(Number);
    const [eh, em] = cls.endTime.split(':').map(Number);
    first.setHours(sh, sm, 0, 0);
    const end = new Date(first);
    end.setHours(eh, em, 0, 0);
    const toStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const escape = (s: string) => s.replace(/[\n,;]/g, ' ');
    const byDay = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][cls.dayOfWeek];
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ERP Tugas//ID',
      'BEGIN:VEVENT',
      `UID:${cls.id}@erp-tasks`,
      `DTSTAMP:${toStamp(now)}`,
      `DTSTART:${toStamp(first)}`,
      `DTEND:${toStamp(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay};COUNT=${cls.totalMeetings}`,
      `SUMMARY:${escape(cls.subject)} (${cls.role === 'mengajar' ? 'Mengajar' : 'Belajar'})`,
      `LOCATION:${escape(cls.location)}`,
      `DESCRIPTION:${escape(cls.notes)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
