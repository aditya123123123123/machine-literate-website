// Anonymous aggregate snapshot supplied for dashboard review, not learner records.
export const liveSnapshot = {
  dryRun: false,
  lessons: {
    'how-ai-learns': {
      fresh_starts: 16,
      continued_sessions: 2,
      completions: 2,
      completion_rate: 0.125,
      completion_seconds: {median: 279, p25: 278, p75: 280},
      device: {desktop: 12, phone: 5},
      steps: [16, 7, 5, 6, 5, 5, 4, 3, 3, 3, 2, 2].map((loads, index) => ({
        step: index + 1,
        loads,
        avg_visible_seconds: [15.7, 17.9, 18.7, 20.8, 15.3, 28.3, 33.1, 4.8, 36.2, 55.5, 16.2, 31.7][index],
        wrong: [0, 4, 0, 0, 1, 2, 0, 0, 0, 0, 0, 0][index],
      })),
      drop_off: {1: 10, 2: 0, 3: 1, 4: 2, 5: 0, 6: 1, 7: 1, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0},
      daily: [
        {day: '2026-12-08', starts: 7, completions: 1},
        {day: '2026-12-09', starts: 4, completions: 0},
        {day: '2026-12-10', starts: 3, completions: 1},
        {day: '2026-12-11', starts: 2, completions: 0},
      ],
    },
  },
};
export const emptyLesson = {
  fresh_starts: 0, continued_sessions: 0, completions: 0, completion_rate: 0,
  completion_seconds: {median: null, p25: null, p75: null},
  device: {desktop: 0, phone: 0}, steps: [], drop_off: {}, daily: [],
};
