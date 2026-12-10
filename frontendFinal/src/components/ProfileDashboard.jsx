import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  Medal,
  Target,
  Trophy,
} from "lucide-react";
import { getStreakStats } from "../utils/streaks.js";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function ProfileDashboard({ profile, submissions, solvedProblems, isLoading, onOpenProblem }) {
  const streak = getStreakStats(submissions);
  const displayName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ")
    || profile?.emailId?.split("@")[0]
    || "Learner";

  return (
    <section className="profile-dashboard">
      <div className="profile-hero">
        <div className="profile-hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR SAFEEXEC PROFILE</div>
          <h1>{displayName}<span className="profile-period">.</span></h1>
          <p>{profile?.emailId || "Your learning journey, all in one place."}</p>
          <span className="profile-joined"><CalendarDays size={14} /> Learning since {formatDate(profile?.createdAt)}</span>
        </div>
        <div className="profile-avatar-large">{displayName.slice(0, 1).toUpperCase()}</div>
        <div className="profile-hero-decoration">PROFILE</div>
      </div>

      <div className="profile-stat-grid">
        <div className="profile-stat-card">
          <span className="profile-stat-icon profile-stat-lime"><CheckCircle2 size={17} /></span>
          <span className="profile-stat-label">Problems solved</span>
          <strong>{solvedProblems.length}</strong>
          <small>Challenges completed</small>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-icon profile-stat-purple"><Target size={17} /></span>
          <span className="profile-stat-label">Total submissions</span>
          <strong>{submissions.length}</strong>
          <small>Attempts saved to your account</small>
        </div>
        <div className="profile-stat-card">
          <span className="profile-stat-icon profile-stat-amber"><Flame size={17} /></span>
          <span className="profile-stat-label">Current streak</span>
          <strong>{streak.current}<span className="stat-unit"> day{streak.current === 1 ? "" : "s"}</span></strong>
          <small>{streak.longest} day{streak.longest === 1 ? "" : "s"} personal best</small>
        </div>
      </div>

      <div className="profile-content-grid">
        <section className="profile-panel streak-panel">
          <div className="profile-panel-heading">
            <div><span className="panel-overline">SHOW UP, GROW EVERY DAY</span><h2><Flame size={19} /> Your practice streak</h2></div>
            <span className="streak-total">{streak.totalDays} active days</span>
          </div>
          <p className="profile-panel-copy">One submission is all it takes to keep a day glowing.</p>
          <div className="week-activity">
            {streak.week.map((day) => (
              <div className="week-day" key={`${day.label}-${day.today ? "today" : "past"}`}>
                <span>{day.label}</span>
                <i className={`${day.active ? "week-day-active" : ""} ${day.today ? "week-day-today" : ""}`}>
                  {day.active ? <CheckCircle2 size={15} /> : null}
                </i>
                {day.today && <small>Today</small>}
              </div>
            ))}
          </div>
          <div className="streak-note"><Medal size={15} /><span>{streak.current ? `You’re on a ${streak.current}-day streak. Keep it going!` : "Solve or submit a problem today to start your streak."}</span></div>
        </section>

        <section className="profile-panel solved-panel">
          <div className="profile-panel-heading">
            <div><span className="panel-overline">PROGRESS THAT ADDS UP</span><h2><Trophy size={18} /> Solved problems</h2></div>
            <span className="panel-total">{solvedProblems.length}</span>
          </div>
          <div className="profile-list">
            {solvedProblems.length ? solvedProblems.map((problem) => (
              <button className="profile-problem-row" key={problem._id} onClick={() => onOpenProblem(problem._id)}>
                <span className="profile-problem-check"><CheckCircle2 size={15} /></span>
                <span className="profile-problem-copy"><strong>{problem.title}</strong><small>{problem.tags}</small></span>
                <span className={`difficulty-badge difficulty-${problem.difficulty}`}>{problem.difficulty}</span>
              </button>
            )) : <div className="profile-empty"><Target size={18} /><span>No solved problems yet. Your first one is waiting.</span></div>}
          </div>
        </section>
      </div>

      <section className="profile-panel submissions-panel">
        <div className="profile-panel-heading">
          <div><span className="panel-overline">YOUR CODING HISTORY</span><h2><Clock3 size={18} /> Recent submissions</h2></div>
          <span className="panel-total">{submissions.length} total</span>
        </div>
        {isLoading ? <div className="profile-empty">Loading your submission history…</div> : submissions.length ? (
          <div className="submission-table-wrap">
            <div className="submission-table-head"><span>PROBLEM</span><span>LANGUAGE</span><span>RESULT</span><span>TEST CASES</span><span>SUBMITTED</span></div>
            {submissions.map((submission) => {
              const problem = submission.problemId;
              return (
                <div className="submission-table-row" key={submission._id}>
                  <span className="submission-problem-name">{problem?.title || "Problem removed"}</span>
                  <span className="submission-language">{submission.language}</span>
                  <span><i className={`submission-status status-${submission.status}`}>{submission.status}</i></span>
                  <span className="submission-cases">{submission.testCasesPassed ?? 0} / {submission.testCasesTotal ?? 0}</span>
                  <span className="submission-date">{formatDate(submission.createdAt)}</span>
                </div>
              );
            })}
          </div>
        ) : <div className="profile-empty"><Clock3 size={18} /><span>Your submissions will show up here when you try a problem.</span></div>}
      </section>
    </section>
  );
}
