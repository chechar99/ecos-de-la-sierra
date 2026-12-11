// Small, original line engravings used throughout the field guide and the HUD.
const paths = {
  paw: '<g fill="currentColor" stroke="none"><path d="M12 10.2c-2.1 0-2.6 2.4-4.1 4-1.6 1.7-3.1 2.4-3.1 4.2 0 2 1.8 3.1 3.4 2.8 1.5-.2 2.5-1 3.8-1 1.4 0 2.3.8 3.8 1 1.7.3 3.4-.8 3.4-2.8 0-1.8-1.6-2.5-3.1-4.2-1.5-1.6-2-4-4.1-4Z"/><ellipse cx="4.3" cy="10" rx="2.1" ry="3" transform="rotate(-27 4.3 10)"/><ellipse cx="9.2" cy="5.9" rx="2.2" ry="3.3" transform="rotate(-13 9.2 5.9)"/><ellipse cx="14.8" cy="5.9" rx="2.2" ry="3.3" transform="rotate(13 14.8 5.9)"/><ellipse cx="19.7" cy="10" rx="2.1" ry="3" transform="rotate(27 19.7 10)"/></g>',
  play:'<path d="m6.8 3.7 13 8.3-13 8.3Z" fill="currentColor" stroke="none"/>',
  book:'<path d="M12 6.2C9.2 4.5 5.7 4 2.8 4.8v14c3.1-.7 6.8-.2 9.2 1.4 2.5-1.6 6.1-2.1 9.2-1.4v-14c-3-.8-6.5-.3-9.2 1.4Z"/><path d="M12 6v14M6 8.2l3 .5m6 0 3-.5"/>',
  settings:'<path d="m9.7 3 .6-1h3.4l.6 2.2 2.2 1.3 2.2-.6 1.7 2.9-1.6 1.6v2.7l1.6 1.6-1.7 3-2.2-.6-2.2 1.2-.6 2.3h-3.4l-.6-2.3-2.2-1.2-2.2.6-1.7-3L5.2 12V9.4L3.6 7.8l1.7-3 2.2.7 2.2-1.3Z" transform="translate(0 1.5)"/><circle cx="12" cy="12.2" r="3.2"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4zM16.5 8a6 6 0 0 1 0 8m2.8-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6"/>',
  full:'<path d="M8.5 3.5h-5v5m12-5h5v5m0 7v5h-5m-7 0h-5v-5"/>',
  exitfull:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  right:'<path d="m9 6 6 6-6 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  pin:'<path d="M19.5 10c0 5.6-7.5 11-7.5 11S4.5 15.6 4.5 10a7.5 7.5 0 0 1 15 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  route:'<path d="m3 17 6-9 4.4 6 2.9-4.2L22 18H2m5.4-7.8 1.8 1 1.3-1.1"/>',
  moon:'<path d="M20 14.2A8.8 8.8 0 0 1 9.7 3a9 9 0 1 0 10.3 11.2Z"/>',
  keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1m-13 3h1m3 0h1m3 0h1m3 0h1m-10 4h8"/>',
  wave:'<path d="M2 9q3-3 6 0t6 0 8 0M2 14q3-3 6 0t6 0 8 0M3 19q3-3 6 0t6 0 6 0"/>',
  wind:'<path d="M2 9h11c4 0 4-6 .4-6-1.7 0-2.7 1-2.8 2.2M3 13h15c4.8 0 4.8-6.4 1-6.4M6 17h6c4.3 0 4.3 5.5.8 5.2"/>',
  crystal:'<path d="m5 7 6-5 6 4 2 7-6 9-7-7zM11 2l-1 10 3 10m-3-10 7-6M5 7l5 5 9 1"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
  pause:'<path d="M7.5 5v14m9-14v14" stroke-width="3"/>',
  jump:'<path d="M12 19V5m-6 6 6-6 6 6"/>',
  spark:'<path d="m12 2 2 7 7 3-7 2-2 8-2-8-7-2 7-3z"/>',
  check:'<path d="m4 12 5.5 6L20 6"/>',
  reset:'<path d="M4 10a8 8 0 1 1 .7 6M4 4v6h6"/>',
  gamepad:'<path d="M7 7h10c3 0 4 2.6 4.8 7.8.8 5.6-2.2 6.2-5.8 1.2H8c-3.6 5-6.6 4.4-5.8-1.2C3 9.6 4 7 7 7Z"/><path d="M7.8 9v5m-2.4-2.5h4.8m5.8-.8h.1m2.1 2h.1"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.9 7.9-2.1 5.9-5.7 2.3 2.1-6z"/>',
} as const
export type Icon = keyof typeof paths
export const icon = (name:Icon, cls='') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
export const rose = `<svg class="windrose" viewBox="0 0 80 80" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width=".8"><circle cx="40" cy="40" r="21"/><circle cx="40" cy="40" r="17" stroke-dasharray="1 3"/><path d="m40 6 4.1 29.9L74 40l-29.9 4.1L40 74l-4.1-29.9L6 40l29.9-4.1z"/><path d="m24 24 16 11 16-11-11 16 11 16-16-11-16 11 11-16z"/><path d="m40 6 0 34 4.1-4.1ZM74 40H40l4.1 4.1ZM40 74V40l-4.1 4.1ZM6 40h34l-4.1-4.1Z" fill="currentColor" stroke="none"/></g></svg>`
