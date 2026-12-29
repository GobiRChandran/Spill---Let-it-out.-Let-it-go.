/**
 * Central Asset Mapping for Rant V2 ("Dark Editorial Surrealism")
 * - Environmental backgrounds use `object-cover`
 * - Isolated foreground objects use `object-contain`
 */
export const RANT_ASSETS = {
  environment: {
    moonlit: '/assets/environment/bg-option-1-moonlit.jpg',
    botanical: '/assets/environment/bg-option-4-botanical.jpg',
    studio: '/assets/environment/dark-editorial-studio-bg.jpg',
    midnight: '/assets/environment/midnight-celestial-bg.jpg',
  },
  speak: {
    balloon: '/assets/balloon/balloon-ember-translucent.png',
    balloonDeflated: '/assets/balloon/balloon-deflated.png',
    cylinder: '/assets/helium-cylinder/cylinder-chrome-rig.png',
  },
  write: {
    paper: '/assets/letter/parchment-cotton.jpg',
    burningPaper: '/assets/letter/parchment-burning.jpg',
    lighter: '/assets/fire/vintage-lighter.png',
  },
  upload: {
    lantern: '/assets/lantern/sky-lantern.png',
    lanternFolded: '/assets/lantern/lantern-folded.png',
    envelope: '/assets/envelope/envelope-handmade.png',
    envelopeOrigamiEmpty: '/assets/envelope/envelope-origami-empty.png',
  },
} as const;
