import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Theme, ThemeCategory, THEME_CATEGORY_LABELS } from '@core/models/theme.model';

/**
 * Theme configuration for display with icon
 */
interface ThemeDisplayConfig {
  theme: Omit<Theme, 'id'>;
  icon: string;
  previewImage?: string;
}

/**
 * Theme icons mapping for each theme
 */
const THEME_ICONS: Record<string, string> = {
  dinosaures: '🦖',
  espace: '🚀',
  animaux: '🐾',
  pirates: '🏴‍☠️',
  superheros: '🦸',
  sport: '⚽',
  nature: '🌳',
  voitures: '🚗',
  princesses: '👑',
  magie: '✨',
  robots: '🤖',
  ocean: '🌊',
  musique: '🎵',
  cuisine: '🍳'
};

/**
 * ThemeSelectorComponent for selecting exercise themes with icons and previews
 * Supports premium/free distinction and category grouping
 * Follows standalone component architecture with signal inputs/outputs
 */
@Component({
  selector: 'task-theme-selector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './theme-selector.component.html',
  styleUrls: ['./theme-selector.component.scss']
})
export class ThemeSelectorComponent {
  /** Input: List of available themes */
  readonly themes = input<Omit<Theme, 'id'>[]>([]);

  /** Input: Currently selected theme name */
  readonly selectedTheme = input<string | null>(null);

  /** Input: Whether user has premium access */
  readonly isPremium = input<boolean>(false);

  /** Input: Whether the selector is disabled */
  readonly disabled = input<boolean>(false);

  /** Output: Emitted when a theme is selected */
  readonly themeSelected = output<string>();

  /** Category labels for display */
  readonly categoryLabels = THEME_CATEGORY_LABELS;

  /** Track hover state for preview effect */
  readonly hoveredTheme = signal<string | null>(null);

  /** Themes grouped by category */
  readonly groupedThemes = computed(() => {
    const themes = this.themes();
    const groups = new Map<ThemeCategory | 'other', ThemeDisplayConfig[]>();

    for (const theme of themes) {
      const category = theme.category || 'other';
      if (!groups.has(category)) {
        groups.set(category, []);
      }
      groups.get(category)!.push({
        theme,
        icon: this.getThemeIcon(theme.name),
        previewImage: theme.images?.[0]
      });
    }

    // Sort themes within each category by sortOrder
    for (const [, themeConfigs] of groups) {
      themeConfigs.sort((a, b) => (a.theme.sortOrder || 0) - (b.theme.sortOrder || 0));
    }

    return groups;
  });

  /** All themes with display config (flat list) */
  readonly themesWithConfig = computed<ThemeDisplayConfig[]>(() => {
    return this.themes().map(theme => ({
      theme,
      icon: this.getThemeIcon(theme.name),
      previewImage: theme.images?.[0]
    }));
  });

  /** Check if a specific theme is selected */
  isSelected(themeName: string): boolean {
    return this.selectedTheme() === themeName;
  }

  /** Check if a theme can be selected based on user's plan */
  canSelect(theme: Omit<Theme, 'id'>): boolean {
    if (this.disabled()) return false;
    if (theme.availability === 'free') return true;
    return this.isPremium();
  }

  /** Get icon for a theme */
  getThemeIcon(themeName: string): string {
    return THEME_ICONS[themeName] || '🎯';
  }

  /** Handle theme selection */
  selectTheme(theme: Omit<Theme, 'id'>): void {
    if (!this.canSelect(theme)) return;
    this.themeSelected.emit(theme.name);
  }

  /** Handle mouse enter for preview effect */
  onMouseEnter(themeName: string): void {
    this.hoveredTheme.set(themeName);
  }

  /** Handle mouse leave for preview effect */
  onMouseLeave(): void {
    this.hoveredTheme.set(null);
  }

  /** Check if theme is hovered */
  isHovered(themeName: string): boolean {
    return this.hoveredTheme() === themeName;
  }

  /** Get category display name */
  getCategoryLabel(category: ThemeCategory | 'other'): string {
    if (category === 'other') return 'Autres';
    return this.categoryLabels[category] || category;
  }

  /** Get array of category entries for iteration */
  getCategoryEntries(): Array<{ category: ThemeCategory | 'other'; themes: ThemeDisplayConfig[] }> {
    const groups = this.groupedThemes();
    const entries: Array<{ category: ThemeCategory | 'other'; themes: ThemeDisplayConfig[] }> = [];

    // Define category order
    const categoryOrder: (ThemeCategory | 'other')[] = [
      'animaux',
      'science',
      'aventure',
      'nature',
      'sports',
      'quotidien',
      'other'
    ];

    for (const category of categoryOrder) {
      const themes = groups.get(category);
      if (themes && themes.length > 0) {
        entries.push({ category, themes });
      }
    }

    return entries;
  }
}
