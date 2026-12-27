export const Feed = Object.freeze({
  OFF: 0, STATIC: 1, NO_SIGNAL: 2, BUFFERING: 3, SEARCHING: 4, BARS: 5, FOUND: 6,
  RESTRICTED: 7, UNAUTHORIZED: 8, HIJACKED: 9, PORTAL: 10, ENVISION: 11,
});

export const AUTHORITY = [
  ['FOLLOW THE', 'RULES.'],
  ['STAY WITHIN', 'THE LIMITS.'],
  ['DO NOT', 'QUESTION.'],
];

export const SEQUENCE = [
  {at: 0, feed: Feed.FOUND, message: 'SIGNAL FOUND.'},
  ...AUTHORITY.map((lines, card) => ({at: 1.45 + card * 1.55, feed: Feed.RESTRICTED, card, message: lines.join(' ')})),
  {at: 6.10, feed: Feed.UNAUTHORIZED, message: 'UNAUTHORIZED TRANSMISSION DETECTED.'},
  {at: 7.72, feed: Feed.HIJACKED, message: 'SYSTEM HIJACKED.'},
  {at: 8.78, feed: Feed.PORTAL, message: 'Portal activation'},
  {at: 12.38, feed: Feed.ENVISION, message: 'ENVISION'},
];

export const TAKEOVER_TIME = 7.72;
export const RECOVERY_TIME = 11.48;
