/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bdgreen: '#006A4E',
        bdgreendark: '#004d38',
        bdred: '#F42A41',
        bdreddark: '#c11b2d',
      }
    },
  },
  plugins: [],
}
