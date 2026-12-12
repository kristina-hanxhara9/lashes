// Weekdays use ISO numbering: 1 Monday ... 7 Sunday. Each day holds a list of [open, close] ranges.
export const DEFAULT_SETTINGS = {
  hours: {
    1: [], 2: [['09:00', '18:00']], 3: [['09:00', '18:00']], 4: [['09:00', '18:00']],
    5: [['09:00', '18:00']], 6: [['09:00', '18:00']], 7: [],
  },
  depositPence: 2000,
  slotStepMins: 30,
  minNoticeHours: 12,
  maxDaysAhead: 60,
};

