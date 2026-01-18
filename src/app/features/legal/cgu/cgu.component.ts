import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * CGU (Conditions Générales d'Utilisation) component
 * Terms of service page for Taskido
 * Follows standalone component architecture
 */
@Component({
  selector: 'task-cgu',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cgu.component.html',
  styleUrls: ['./cgu.component.scss']
})
export class CguComponent {
  /** Last update date for the CGU */
  readonly lastUpdated = '1er janvier 2025';
}
