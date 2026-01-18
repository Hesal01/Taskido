import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * Mentions légales (Legal notices) component
 * Required legal information page for Belgian websites
 * Follows standalone component architecture
 */
@Component({
  selector: 'task-mentions',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './mentions.component.html',
  styleUrls: ['./mentions.component.scss']
})
export class MentionsComponent {
  /** Last update date for the legal notices */
  readonly lastUpdated = '1er janvier 2025';
}
