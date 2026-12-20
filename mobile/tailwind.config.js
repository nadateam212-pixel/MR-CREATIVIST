/** @type {import("tailwindcss").Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        mr: {
          primary: "var(--mr-primary)",
          secondary: "var(--mr-secondary)",
          highlight: "var(--mr-highlight)",
          navy: "var(--mr-navy)",
          ink: "var(--mr-ink)",
          background: "var(--mr-background)",
          surface: "var(--mr-surface)",
          surfaceSoft: "var(--mr-surface-soft)",
          text: "var(--mr-text)",
          muted: "var(--mr-muted)",
          border: "var(--mr-border)",
          success: "var(--mr-success)",
          warning: "var(--mr-warning)",
          danger: "var(--mr-danger)",
          purple: "var(--mr-purple)",
          cyan: "var(--mr-cyan)",
          orange: "var(--mr-orange)",
          pink: "var(--mr-pink)",
        }
      },
      borderRadius: { control: "14px", card: "18px", shell: "22px", hero: "24px" }
    }
  },
  plugins: []
};
