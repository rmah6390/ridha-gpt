/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#151515',
        surface: '#202020',
        accent: '#ffffff',
        accentMuted: '#b0b0b0',
      },
    },
  },
  plugins: [],
};
