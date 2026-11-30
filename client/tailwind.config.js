/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        relief: {
          red: '#DC2626',
          darkred: '#991B1B',
          amber: '#F59E0B',
          blue: '#2563EB',
          navy: '#1E3A8A',
          teal: '#0D9488',
          slate: '#0F172A'
        }
      }
    },
  },
  plugins: [],
}
