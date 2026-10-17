/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border, 214 32% 91%))",
        background: "hsl(var(--background, 222 47% 11%))",
        foreground: "hsl(var(--foreground, 210 40% 98%))",
        primary: {
          DEFAULT: "hsl(var(--primary, 217 91% 60%))",
          foreground: "hsl(var(--primary-foreground, 222 47% 11%))",
        },
        card: {
          DEFAULT: "hsl(var(--card, 222 47% 14%))",
          foreground: "hsl(var(--card-foreground, 210 40% 98%))",
        },
        severity: {
          undamaged: "#10b981", // Emerald Green
          minor: "#3b82f6",     // Sky Blue
          moderate: "#f59e0b",  // Amber Orange
          severe: "#ef4444",    // Crimson Red
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
