import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * CancelComponent for Stripe payment cancellation redirect
 * Displays message when user cancels checkout
 * Follows standalone component architecture
 */
@Component({
  selector: 'task-cancel',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="cancel-container">
      <div class="cancel-card">
        <!-- Cancel icon -->
        <div class="cancel-icon">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <!-- Cancel message -->
        <h1 class="cancel-title">Paiement annulé</h1>

        <p class="cancel-message">
          Votre paiement a été annulé. Aucun montant n'a été débité de votre compte.
        </p>

        <!-- Reassurance section -->
        <div class="info-box">
          <h2>Pas de souci !</h2>
          <p>
            Vous pouvez continuer à utiliser Taskido gratuitement avec 5 fiches par mois.
            Si vous changez d'avis, l'abonnement Premium est disponible à tout moment.
          </p>
        </div>

        <!-- Benefits reminder -->
        <div class="benefits-reminder">
          <h3>Avec le plan Premium, vous auriez accès à :</h3>
          <ul class="benefits-list">
            <li>
              <span class="benefit-icon">&#9734;</span>
              Génération illimitée de fiches
            </li>
            <li>
              <span class="benefit-icon">&#9734;</span>
              Tous les thèmes personnalisés
            </li>
            <li>
              <span class="benefit-icon">&#9734;</span>
              Export PDF sans watermark
            </li>
          </ul>
        </div>

        <!-- CTA buttons -->
        <div class="cancel-actions">
          <a routerLink="/pricing" class="btn btn-primary">
            Revoir les tarifs
          </a>
          <a routerLink="/dashboard" class="btn btn-secondary">
            Retour au tableau de bord
          </a>
        </div>

        <!-- Help text -->
        <p class="help-text">
          Des questions ? N'hésitez pas à nous contacter, nous serons ravis de vous aider.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .cancel-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
    }

    .cancel-card {
      background: white;
      border-radius: 1rem;
      padding: 3rem 2rem;
      max-width: 500px;
      width: 100%;
      text-align: center;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
    }

    .cancel-icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 1.5rem;
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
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

    .cancel-title {
      font-size: 1.75rem;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 1rem;
    }

    .cancel-message {
      color: #64748b;
      font-size: 1rem;
      line-height: 1.6;
      margin: 0 0 2rem;
    }

    .info-box {
      background: #fef3c7;
      border-radius: 0.75rem;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
      text-align: left;
      border: 1px solid #fde68a;

      h2 {
        font-size: 1rem;
        font-weight: 600;
        color: #92400e;
        margin: 0 0 0.5rem;
      }

      p {
        color: #78350f;
        font-size: 0.9375rem;
        line-height: 1.5;
        margin: 0;
      }
    }

    .benefits-reminder {
      background: #f8fafc;
      border-radius: 0.75rem;
      padding: 1.5rem;
      margin-bottom: 2rem;
      text-align: left;

      h3 {
        font-size: 0.9375rem;
        font-weight: 600;
        color: #334155;
        margin: 0 0 1rem;
      }
    }

    .benefits-list {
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

    .benefit-icon {
      width: 20px;
      height: 20px;
      background: #e0e7ff;
      color: #4f46e5;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.625rem;
      flex-shrink: 0;
    }

    .cancel-actions {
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
      .cancel-card {
        padding: 3rem;
      }

      .cancel-actions {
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
export class CancelComponent {
  // Simple component with no logic needed
  // All navigation is handled via RouterLink in template
}
