// Advances a date by one calendar month, clamping to the last valid day of
// the target month instead of overflowing (e.g. Jan 31 -> Feb 28, not Mar 3).
export const addOneMonthClamped = (date) => {
    const d = new Date(date);
    const day = d.getDate();
    const target = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const lastDayOfTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, lastDayOfTargetMonth));
    target.setHours(d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
    return target;
};
