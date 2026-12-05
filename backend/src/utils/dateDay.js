export const startOfToday = (now = new Date()) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d;
};
