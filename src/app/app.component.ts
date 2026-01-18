import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent, FooterComponent } from '@shared/components';

/**
 * Root application component
 * Provides the main layout structure with header, content area, and footer
 * Uses standalone component architecture
 */
@Component({
  selector: 'task-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  /** Application title */
  readonly title = 'Taskido';
}
