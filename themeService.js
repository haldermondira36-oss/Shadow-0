/**
 * ASCEND — THEME SERVICE
 * Applies theme, density and accessibility tokens to the document root.
 * Because every visual rule is token-driven (see styles/tokens.css), this
 * updates the entire application instantly with no per-page logic.
 */

class ThemeService {
  apply(settings) {
    const root = document.documentElement;

    if (settings.theme && settings.theme !== 'default') {
      root.setAttribute('data-theme', settings.theme);
    } else {
      root.removeAttribute('data-theme');
    }

    if (settings.density && settings.density !== 'default') {
      root.setAttribute('data-density', settings.density);
    } else {
      root.removeAttribute('data-density');
    }

    root.setAttribute('data-contrast', settings.highContrast ? 'high' : 'normal');
    root.style.colorScheme = 'dark';
  }
}

export const themeService = new ThemeService();
