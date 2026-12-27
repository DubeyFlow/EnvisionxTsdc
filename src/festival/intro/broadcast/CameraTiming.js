export const WALK_START = 4.42;
export const WALK_END = 12.26;
export const PREVIEW_CUE = 14.25;
export const REACTION_CUE = PREVIEW_CUE + 7.89;
export const GRAB_START = PREVIEW_CUE + 8.78;
export const GRAB_CONTACT = GRAB_START + 1.12;
export const GRAB_END = GRAB_START + 2.61;
export const SCREEN_CROSS = GRAB_END + .60;
export const TUNNEL_START = SCREEN_CROSS - .18;
export const FINAL_BEATS = {lost: .30, override: .99, liberated: 1.71, logo: 2.53, handoff: 4.11, end: 5.15};
export const RULE_BARRIERS = [.64, 1.16, 1.70];
export const BREAK_CUE = 2.04;
export const PREVIEW_DURATION = SCREEN_CROSS + FINAL_BEATS.end;
// The edit clock drives picture and sound. The scene clock retains the
// authored gait, attachments, and compositions across editorial ellipses.
const EDIT = [
  [0, 1.95, 0, 3.55],
  [1.95, 3.54, 5.12, 6.71],
  [3.54, 5.29, 10.55, 12.30],
  [5.29, 6.12, 12.30, PREVIEW_CUE],
  [6.12, 6.54, PREVIEW_CUE, PREVIEW_CUE + 1.45],
  [6.54, 7.10, PREVIEW_CUE + 1.45, PREVIEW_CUE + 3],
  [7.10, 7.66, PREVIEW_CUE + 3, PREVIEW_CUE + 4.55],
  [7.66, 8.23, PREVIEW_CUE + 4.55, PREVIEW_CUE + 6.10],
  [8.23, 8.96, PREVIEW_CUE + 6.10, PREVIEW_CUE + 7.72],
  [8.96, 9.90, PREVIEW_CUE + 7.72, GRAB_START],
  [9.90, 13.11, GRAB_START, SCREEN_CROSS],
  [13.11, 17.15, SCREEN_CROSS, PREVIEW_DURATION],
];
export const EDIT_DURATION = EDIT.at(-1)[1];

export function sceneTime(elapsed) {
  const [start, end, from, to] = EDIT.find((row) => elapsed < row[1]) ?? EDIT.at(-1);
  return from + (to - from) * Math.max(0, Math.min(1, (elapsed - start) / (end - start)));
}

export function editTime(time) {
  for (const [start, end, from, to] of EDIT) {
    if (time <= from) return start;
    if (time < to) return start + (end - start) * (time - from) / (to - from);
  }
  return EDIT_DURATION;
}
export function steppedPoseTime(time) {
  if(time<5.12||time>WALK_END||(time>6.71&&time<10.55))return time;
  const edit=editTime(time),cut=time<10.55?1.95:3.54;
  return sceneTime(cut+Math.floor((edit-cut)*12+1e-6)/12);
}
export const STILL_TIMES = {
  entrance: 1.45, racks: 3.08, stranger: 6.24, tracking: 10.88, discovery: 13.22,
  signal: 15.02, rules: 16.52, limits: 18.07, question: 19.62, warning: 21.08,
  hijack: 22.92, reaction: GRAB_START + .64, fingertips: GRAB_START + .24,
  impact: GRAB_CONTACT + .060, contact: GRAB_CONTACT + .26, pull: GRAB_START + 1.77,
  crossing: GRAB_START + 2.04, portal: TUNNEL_START - .025,
  tunnel: SCREEN_CROSS + .20, lost: SCREEN_CROSS + .58, override: SCREEN_CROSS + 1.28,
  liberated: SCREEN_CROSS + 2.12, climax: SCREEN_CROSS + 2.28, assembly: SCREEN_CROSS + 2.78, reveal: SCREEN_CROSS + 3.67,
  handoff: SCREEN_CROSS + 4.49,
};
