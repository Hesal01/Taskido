import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';

/**
 * SuccessComponent for Stripe payment success redirect
 * Displays confirmation message after successful subscription
 * Follows standalone component architecture with signals for state
 *
 * Note: User subscription status is automatically updated via Firestore
 * observable when the Stripe webhook processes the payment
 */
@Component({
  selector: 'task-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="success-container">
      <div class="success-card">
        <!-- Success icon -->
        <div class="success-icon">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <!-- Success message -->
        <h1 class="success-title">Merci pour votre abonnement !</h1>

        <p class="success-message">
          Votre paiement a bien été traité. Vous avez maintenant accès à toutes
          les fonctionnalités Premium de Taskido.
        </p>

        <!-- Premium features recap -->
        <div class="features-recap">
          <h2>Vous avez maintenant accès à :</h2>
          <ul class="features-list">
            <li>
              <span class="feature-icon">&#10003;</span>
              Génération illimitée de fiches
            </li>
            <li>
              <span class="feature-icon">&#10003;</span>
              Tous les thèmes personnalisés
            </li>
            <li>
              <span class="feature-icon">&#10003;</span>
              Export PDF sans watermark
            </li>
            <li>
              <span class="feature-icon">&#10003;</span>
              Support prioritaire
            </li>
          </ul>
        </div>

        <!-- CTA buttons -->
        <div class="success-actions">
          <a routerLink="/generator" class="btn btn-primary">
            Créer une fiche
          </a>
          <a routerLink="/dashboard" class="btn btn-secondary">
            Aller au tableau de bord
          </a>
        </div>

        <!-- Help text -->
        <p class="help-text">
          Un email de confirmation vous a été envoyé. Si vous avez des questions,
          n'hésitez pas à nous contacter.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .success-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
    }

    .success-card {
      background: white;
      border-radius: 1rem;
      padding: 3rem 2rem;
      max-width: 500px;
      width: 100%;
      text-align: center;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
    }

    .success-icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 1.5rem;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 48px;
        height: 48px;
        color: white;
      }
    }

    .success-title {
      font-size: 1.75rem;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 1rem;
    }

    .success-message {
      color: #64748b;
      font-size: 1rem;
      line-height: 1.6;
      margin: 0 0 2rem;
    }

    .features-recap {
      background: #f8fafc;
      border-radius: 0.75rem;
      padding: 1.5rem;
      margin-bottom: 2rem;
      text-align: left;

      h2 {
        font-size: 1rem;
        font-weight: 600;
        color: #334155;
        margin: 0 0 1rem;
      }
    }

    .features-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;

      li {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        color: #475569;
        font-size: 0.9375rem;
      }
    }

    .feature-icon {
      width: 20px;
      height: 20px;
      background: #dcfce7;
      color: #16a34a;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .success-actions {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.875rem 1.5rem;
      font-size: 1rem;
      font-weight: 600;
      border-radius: 0.5rem;
      text-decoration: none;
      transition: all 0.2s ease;
      cursor: pointer;
      border: none;
    }

    .btn-primary {
      background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
      color: white;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
      }
    }

    .btn-secondary {
      background: white;
      color: #4f46e5;
      border: 2px solid #e0e7ff;

      &:hover {
        background: #f8fafc;
        border-color: #c7d2fe;
      }
    }

    .help-text {
      color: #94a3b8;
      font-size: 0.875rem;
      margin: 0;
    }

    @media (min-width: 480px) {
      .success-card {
        padding: 3rem;
      }

      .success-actions {
        flex-direction: row;
        justify-content: center;
      }

      .btn {
        flex: 1;
        max-width: 200px;
      }
    }
  `]
})
export class SuccessComponent implements OnInit {
  private route = inject(ActivatedRoute);

  /** Session ID from Stripe redirect (for potential tracking/debugging) */
  readonly sessionId = signal<string | null>(null);

  ngOnInit(): void {
    // Extract session_id from query params if present
    // This can be used for tracking or verification purposes
    const sessionIdParam = this.route.snapshot.queryParamMap.get('session_id');
    if (sessionIdParam) {
      this.sessionId.set(sessionIdParam);
    }
    // User subscription status will automatically update via Firestore observable
    // when the Stripe webhook processes the payment
  }
}
