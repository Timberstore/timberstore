// Midnight 8 January 2027, Europe/Bratislava (CET).
export const holidayEnd = Date.UTC(2027, 0, 7, 23);
export const holidayActive = (now = Date.now()) => now < holidayEnd;
