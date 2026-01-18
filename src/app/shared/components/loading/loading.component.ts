import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Loading component for async operations
 * Displays a spinner with optional message
 * Follows standalone component architecture with signals
 */
@Component({
  selector: 'task-loading',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './loading.component.html',
  styleUrls: ['./loading.component.scss']
})
export class LoadingComponent {
  /** Loading message to display below spinner */
  readonly message = input<string>('Chargement...');

  /** Size variant: 'small' | 'medium' | 'large' */
  readonly size = input<'small' | 'medium' | 'large'>('medium');

  /** Whether to show as overlay (full container coverage) */
  readonly overlay = input<boolean>(false);

  /** Whether to show the text message */
  readonly showMessage = input<boolean>(true);
}
