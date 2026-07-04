/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          light: '#f5f5f5',
          dark: '#1a1a1a',
        },
      },
    },
  },
  plugins: [],
}
