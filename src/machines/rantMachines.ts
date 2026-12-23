export type AppScreen =
  | 'welcome'
  | 'speak'
  | 'write'
  | 'upload'
  | 'checkin'
  | 'closing';

/** Experience A: Voice Balloon */
export type VoiceBalloonState =
  | 'idle'
  | 'armed'
  | 'listening'
  | 'paused'
  | 'stopped'
  | 'detaching'
  | 'floating'
  | 'empty';

/** Experience B: Burning Letter */
export type BurningLetterState =
  | 'blank'
  | 'composing'
  | 'ready'
  | 'igniting'
  | 'burning'
  | 'collapsing'
  | 'ash'
  | 'empty';

/** Experience C: Envelope Flight */
export type EnvelopeFlightState =
  | 'closed'
  | 'opening'
  | 'receiving'
  | 'sealing'
  | 'attaching'
  | 'lifting'
  | 'floating'
  | 'empty';
