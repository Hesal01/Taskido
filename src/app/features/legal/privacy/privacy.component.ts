import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * Privacy policy component
 * GDPR-compliant privacy policy page for Taskido
 * Follows standalone component architecture
 */
@Component({
  selector: 'task-privacy',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './privacy.component.html',
  styleUrls: ['./privacy.component.scss']
})
export class PrivacyComponent {
  /** Last update date for the privacy policy */
  readonly lastUpdated = '1er janvier 2025';
}
