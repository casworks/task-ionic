import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'kuliah-tasks',
    loadComponent: () => import('./kuliah-tasks/kuliah-tasks.page').then((m) => m.KuliahTasksPage),
  },
  {
    path: 'hustle-projects',
    loadComponent: () => import('./hustle-projects/hustle-projects.page').then((m) => m.HustleProjectsPage),
  },
  {
    path: 'analytics',
    loadComponent: () => import('./analytics/analytics.page').then((m) => m.AnalyticsPage),
  },
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings.page').then((m) => m.SettingsPage),
  },
  {
    path: 'class-schedule',
    loadComponent: () => import('./class-schedule/class-schedule.page').then((m) => m.ClassSchedulePage),
  },
  {
    path: 'calendar',
    loadComponent: () => import('./calendar/calendar.page').then((m) => m.CalendarPage),
  },
  {
    path: 'ionic-lab',
    loadComponent: () => import('./ionic-lab/ionic-lab.page').then((m) => m.IonicLabPage),
  },
];
