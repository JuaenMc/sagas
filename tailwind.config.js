/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        sagas: {
          linen: '#FAF9F6',
          bg: '#FAF9F6',
          white: '#FFFFFF',
          border: '#EDEAE4',
          borderSoft: '#F4F1EC',
          ink: '#2D3142',
          neutral: '#2D3142',
          stone: '#6B7280',
          primary: '#E4602C',
          coral: '#FF6B5B',
          salmon: '#F87161',
          terracotta: '#FF6B5B',
          terracottaHover: '#E4602C',
          terracottaSoft: '#FFF1EE',
          secondary: '#A8C686',
          tertiary: '#F4A26B',
          sage: '#254F3A',
          sageSoft: '#EAF4E4',
          image: '#F5F3EF',
        },
      },
      maxWidth: {
        store: '80rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(26, 25, 24, 0.04)',
        elev: '0 8px 24px rgba(26, 25, 24, 0.06)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s ease-out',
        'fade-in': 'fade-in 0.3s ease-out',
      },
    },
  },
  plugins: [],
};
