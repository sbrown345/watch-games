export const NIGHT = "#0f172a";
export const SLIME = "#a6e22e";
export const FONT = "fredoka.woff2";

// The slime from monkeyjump's logo.
export const slime = `<path d="M-14 5C-14 -7 -8 -11.5 0 -11.5S14 -7 14 5C14 11.5 -14 11.5 -14 5Z" fill="${SLIME}"/><circle cx="-4.5" cy="-1.5" r="4.2" fill="#fff"/><circle cx="6" cy="-1.5" r="4.2" fill="#fff"/><g class="pupils" fill="${NIGHT}"><circle cx="-3.5" cy="-1" r="2.3"/><circle cx="7" cy="-1" r="2.3"/></g><path d="M-2.5 4.5Q1 8 4.5 4.5" fill="none" stroke="${NIGHT}" stroke-width="1.8" stroke-linecap="round"/>`;
export const tabIcon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${NIGHT}"/><g transform="translate(16 16.5) rotate(8)">${slime}</g></svg>`)}`;
