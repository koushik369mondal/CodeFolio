/** @type {import('tailwindcss').Config} */
function withOpacity(variableName) {
  return ({ opacityValue }) => {
    if (opacityValue !== undefined) {
      return `rgba(var(${variableName}-rgb), ${opacityValue})`;
    }
    return `var(${variableName})`;
  };
}

export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"JetBrains Mono Variable"', '"Geist Mono"', 'ui-monospace', 'monospace'],
        display: ['Inter', 'system-ui', 'sans-serif'],
        montserrat: ['Montserrat', 'system-ui', 'sans-serif'],
        brand: ['Onest', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        brand: 'var(--brand)',
        highlight: 'var(--highlight)',
        'card-edge': 'var(--card-edge)',
        'card-edge-hover': 'var(--card-edge-hover)',
        'card-fill': 'var(--card-fill)',

        // Application semantic color mappings
        bg: withOpacity('--bg'),
        sidebar: withOpacity('--sidebar'),
        card: 'var(--card)',
        surface: {
          DEFAULT: withOpacity('--surface'),
          2: withOpacity('--surface-2'),
          3: withOpacity('--surface-3'),
        },
        'surface-2': withOpacity('--surface-2'),
        'surface-3': withOpacity('--surface-3'),
        line: withOpacity('--line'),
        text: {
          DEFAULT: withOpacity('--text'),
          secondary: withOpacity('--text-secondary'),
        },
        'text-secondary': withOpacity('--text-secondary'),
        muted: withOpacity('--muted'),
        accent: {
          DEFAULT: withOpacity('--accent'),
          hover: withOpacity('--accent-hover'),
        },
        'accent-hover': withOpacity('--accent-hover'),
        easy: withOpacity('--easy'),
        medium: withOpacity('--medium'),
        hard: withOpacity('--hard'),
        success: withOpacity('--success'),
        danger: withOpacity('--danger'),
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [],
};
