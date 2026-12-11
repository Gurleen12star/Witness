// No DOM types here: vite.config.ts imports this file to add the script to each page.

export const THEME_STORAGE_KEY = "witness-theme";

/**
 * Inline script for both pages' <head>, added by a Vite plugin so there's one copy. Runs before
 * first paint so the page never flashes the wrong theme. Storage and the system preference are
 * read separately: blocked storage (some private modes and in-app browsers) must still fall back
 * to the system's dark mode.
 */
export const themeBootScript = `(function(){var t;try{t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}if(t!=="light"&&t!=="dark"){try{t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){}}if(t==="dark")document.documentElement.classList.add("dark");try{var m=localStorage.getItem("witness-motion");if(m==="on"||m==="off")document.documentElement.dataset.motion=m}catch(e){}})();`;
