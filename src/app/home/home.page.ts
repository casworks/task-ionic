import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonBadge,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  analyticsOutline,
  briefcaseOutline,
  calendarOutline,
  flaskOutline,
  schoolOutline,
  settingsOutline,
  timeOutline,
} from 'ionicons/icons';
import { Data } from '../data';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [CommonModule, RouterLink, IonBadge, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonListHeader, IonTitle, IonToolbar],
})
export class HomePage {
  constructor(readonly data: Data) {
    addIcons({ schoolOutline, briefcaseOutline, analyticsOutline, timeOutline, settingsOutline, calendarOutline, flaskOutline });
  }

  get upcoming() {
    return this.data.upcomingDeadlines(3);
  }

  get classesToday() {
    const today = new Date();
    return this.data.classesOnDate(today).map((cls) => ({
      cls,
      meetingNumber: this.data.meetingNumberOn(cls, today),
    }));
  }
}
