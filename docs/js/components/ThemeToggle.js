import { html, useState } from "../html.js";

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  return dark;
}

export default function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  return html`<button onClick=${() => setDark(toggleTheme())} aria-label="Toggle theme" className="fab">${dark ? "☀️" : "🌙"}</button>`;
}
