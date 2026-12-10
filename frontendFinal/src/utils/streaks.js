function localDayOrdinal(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function getStreakStats(submissions) {
  const practiceDays = new Set(
    submissions
      .map((submission) => localDayOrdinal(submission.createdAt))
      .filter((day) => day !== null),
  );
  const sortedDays = [...practiceDays].sort((a, b) => a - b);
  const now = new Date();
  const today = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);

  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of sortedDays) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  const latest = sortedDays.at(-1);
  let current = 0;
  if (latest === today || latest === today - 1) {
    for (let day = latest; practiceDays.has(day); day -= 1) current += 1;
  }

  const week = Array.from({ length: 7 }, (_, index) => {
    const day = today - 6 + index;
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
    return {
      label: date.toLocaleDateString("en", { weekday: "short" }),
      active: practiceDays.has(day),
      today: day === today,
    };
  });

  return { current, longest, totalDays: practiceDays.size, week };
}
