/** @type {import('tailwindcss').Config} */
// Brand scales — same values as lib/theme.ts and the web's src/redesign/tokens.css.
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        burgundy: {
          50: '#f8f1f2', 100: '#efe0e3', 200: '#dcc0c6', 300: '#c096a0', 400: '#9c6875',
          500: '#7e4655', 600: '#6a3743', 700: '#582c36', 800: '#47222b', 900: '#381a21', 950: '#2e1419',
        },
        gold: {
          50: '#fbf8f2', 100: '#f4ede0', 200: '#e9dcc2', 300: '#dac8a3', 400: '#c9b183',
          500: '#b59868', 600: '#9a7d52', 700: '#7c6443', 800: '#5f4d35', 900: '#3f3424',
        },
        paper: '#faf7f2',
      },
      fontFamily: {
        almarai: ['Almarai_400Regular'],
        'almarai-bold': ['Almarai_700Bold'],
        'almarai-extrabold': ['Almarai_800ExtraBold'],
        amiri: ['Amiri_400Regular'],
        'amiri-bold': ['Amiri_700Bold'],
      },
      borderRadius: {
        card: '16px',
        btn: '12px',
      },
    },
  },
  plugins: [],
};
