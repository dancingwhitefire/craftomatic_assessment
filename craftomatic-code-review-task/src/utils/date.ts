export const isSameDate = (date: Date, other: Date) => date.toDateString() === other.toDateString();

export const months = [
  { label: "months.january", default: "Januar" },
  { label: "months.february", default: "Februar" },
  { label: "months.march", default: "März" },
  { label: "months.april", default: "April" },
  { label: "months.may", default: "Mai" },
  { label: "months.june", default: "Juni" },
  { label: "months.july", default: "Juli" },
  { label: "months.august", default: "August" },
  { label: "months.september", default: "September" },
  { label: "months.october", default: "Oktober" },
  { label: "months.november", default: "November" },
  { label: "months.december", default: "Dezember" },
];

export const weekdaysShort = [
  { label: "weekdays_short.sunday", default: "So" },
  { label: "weekdays_short.monday", default: "Mo" },
  { label: "weekdays_short.tuesday", default: "Di" },
  { label: "weekdays_short.wednesday", default: "Mi" },
  { label: "weekdays_short.thursday", default: "Do" },
  { label: "weekdays_short.friday", default: "Fr" },
  { label: "weekdays_short.saturday", default: "Sa" },
];