import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Code2,
  Command,
  Eye,
  EyeOff,
  FileCode2,
  Filter,
  Flame,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MessageCircle,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import ProfileDashboard from "./components/ProfileDashboard.jsx";
import ProblemAssistant from "./components/ProblemAssistant.jsx";

const languageOptions = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "cpp", label: "C++" },
  { value: "java", label: "Java" },
  { value: "c", label: "C" },
  { value: "csharp", label: "C#" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "kotlin", label: "Kotlin" },
  { value: "typescript", label: "TypeScript" },
];

const difficultyStyles = {
  easy: "difficulty-easy",
  medium: "difficulty-medium",
  hard: "difficulty-hard",
};

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function getVideoUrl(problem) {
  if (typeof problem.videoSolution === "string") {
    try {
      const url = new URL(problem.videoSolution);
      if (url.protocol === "https:" && ["youtube.com", "www.youtube.com", "youtu.be", "www.youtu.be"].includes(url.hostname)) {
        return url.href;
      }
    } catch {
      // Fall back to a search link when the optional video URL is invalid.
    }
  }
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${problem.title} ${problem.tags} problem solution explained`)}`;
}

async function api(path, options = {}) {
  const apiBaseUrl = (import.meta.env.VITE_API_URL || "https://safeexec-multilanguage-code-execution-ck4t.onrender.com").replace(/\/$/, "");
  const response = await fetch(`${apiBaseUrl}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();

  if (!response.ok) {
    throw new Error(text.replace(/^Error:\s*/, "").trim() || `Request failed (${response.status})`);
  }

  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function App() {
  const [userEmail, setUserEmail] = useState(() => sessionStorage.getItem("safeexec-email") || "");
  const [problems, setProblems] = useState([]);
  const [solvedIds, setSolvedIds] = useState([]);
  const [profile, setProfile] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingProblem, setIsLoadingProblem] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState("problems");
  const [showAuth, setShowAuth] = useState(!userEmail);
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleResults, setConsoleResults] = useState(null);
  const [consoleError, setConsoleError] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [runMode, setRunMode] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatProblemId, setChatProblemId] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState("");

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [allProblems, solvedProblems, userProfile, userSubmissions] = await Promise.all([
        api("/problem/getAllProblem"),
        api("/problem/problemSolvedByUser"),
        api("/user/profile"),
        api("/submission/mine"),
      ]);
      const list = Array.isArray(allProblems) ? allProblems : [];
      setProblems(list);
      setSolvedIds(Array.isArray(solvedProblems) ? solvedProblems.map((item) => item._id) : []);
      setProfile(userProfile);
      setSubmissions(Array.isArray(userSubmissions) ? userSubmissions : []);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      if (/token|unauthorized|jwt|login/i.test(getErrorMessage(loadError))) {
        setShowAuth(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userEmail) loadDashboard();
  }, [loadDashboard, userEmail]);

  useEffect(() => {
    if (!selectedId || !userEmail) {
      setSelectedProblem(null);
      return;
    }
    let active = true;
    setIsLoadingProblem(true);
    setConsoleResults(null);
    setConsoleError("");
    api(`/problem/problemById/${encodeURIComponent(selectedId)}`)
      .then((problem) => {
        if (!active) return;
        setSelectedProblem(problem);
        const starter = problem.startCode?.find((item) => item.language === language)
          || problem.startCode?.[0];
        setLanguage(starter?.language || "javascript");
        setCode(starter?.initialCode || "");
      })
      .catch((loadError) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoadingProblem(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, userEmail]);

  useEffect(() => {
    if (chatProblemId && chatProblemId !== selectedId) {
      setChatOpen(false);
      setChatMessages([]);
      setChatProblemId("");
    }
  }, [chatProblemId, selectedId]);

  const filteredProblems = useMemo(() => problems.filter((problem) => {
    const matchesDifficulty = filter === "all" || problem.difficulty === filter;
    const matchesSearch = `${problem.title} ${problem.tags}`.toLowerCase().includes(search.toLowerCase());
    const matchesView = activeView !== "solved" || solvedIds.includes(problem._id);
    return matchesDifficulty && matchesSearch && matchesView;
  }), [activeView, filter, problems, search, solvedIds]);

  const solvedCount = solvedIds.length;
  const progress = problems.length ? Math.round((solvedCount / problems.length) * 100) : 0;

  async function handleAuth(event) {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    const formData = new FormData(event.currentTarget);
    const isRegister = authMode === "register";
    const email = String(formData.get("emailId") || "").trim();
    const payload = {
      emailId: email,
      password: String(formData.get("password") || ""),
    };
    if (isRegister) {
      payload.firstName = String(formData.get("firstName") || "").trim();
      payload.lastName = String(formData.get("lastName") || "").trim();
    }
    try {
      await api(`/user/${isRegister ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      sessionStorage.setItem("safeexec-email", email);
      setUserEmail(email);
      setShowAuth(false);
      setError("");
    } catch (authFailure) {
      setAuthError(getErrorMessage(authFailure));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await api("/user/logout", { method: "POST" });
    } catch (logoutError) {
      setError(getErrorMessage(logoutError));
      return;
    }
    sessionStorage.removeItem("safeexec-email");
    setUserEmail("");
    setProblems([]);
    setSolvedIds([]);
    setProfile(null);
    setSubmissions([]);
    setSelectedProblem(null);
    setShowAuth(true);
  }

  async function executeCode(mode) {
    if (!selectedProblem || !code.trim()) {
      setConsoleOpen(true);
      setConsoleError("Add some code before running it.");
      return;
    }
    setConsoleOpen(true);
    setConsoleError("");
    setConsoleResults(null);
    setIsRunning(true);
    setRunMode(mode);
    try {
      const result = await api(`/submission/${mode}/${encodeURIComponent(selectedProblem._id)}`, {
        method: "POST",
        body: JSON.stringify({ code, language }),
      });
      setConsoleResults(result);
      if (mode === "submit" && result?.status === "accepted") {
        setSolvedIds((current) => current.includes(selectedProblem._id)
          ? current
          : [...current, selectedProblem._id]);
        loadDashboard();
      }
    } catch (executionError) {
      setConsoleError(getErrorMessage(executionError));
    } finally {
      setIsRunning(false);
    }
  }

  function changeLanguage(nextLanguage) {
    setLanguage(nextLanguage);
    const starter = selectedProblem?.startCode?.find((item) => item.language === nextLanguage);
    if (starter) setCode(starter.initialCode);
  }

  function openProblemAssistant() {
    if (chatProblemId !== selectedProblem?._id) {
      setChatProblemId(selectedProblem?._id || "");
      setChatMessages([{
        role: "assistant",
        text: `I’m ready to help you understand “${selectedProblem?.title}”. Ask me about the statement, examples, or how to approach it.`,
      }]);
    }
    setChatError("");
    setChatOpen(true);
  }

  async function sendChatMessage(question) {
    if (!selectedProblem || !question.trim() || chatBusy) return;
    const history = chatMessages.slice(-8);
    setChatMessages((current) => [...current, { role: "user", text: question }]);
    setChatError("");
    setChatBusy(true);
    try {
      const result = await api("/assistant/chat", {
        method: "POST",
        body: JSON.stringify({
          question,
          history,
          problem: {
            title: selectedProblem.title,
            description: selectedProblem.description,
            difficulty: selectedProblem.difficulty,
            tags: selectedProblem.tags,
            visibleTestCases: selectedProblem.visibleTestCases,
          },
        }),
      });
      setChatMessages((current) => [...current, { role: "assistant", text: result.answer }]);
    } catch (chatFailure) {
      setChatError(getErrorMessage(chatFailure));
    } finally {
      setChatBusy(false);
    }
  }

  if (showAuth) {
    return (
      <AuthScreen
        mode={authMode}
        setMode={(mode) => {
          setAuthMode(mode);
          setAuthError("");
        }}
        onSubmit={handleAuth}
        busy={authBusy}
        error={authError}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActiveView("problems"); setSelectedId(""); setSelectedProblem(null); }}>
          <span className="brand-mark"><Code2 size={20} strokeWidth={2.6} /></span>
          <span>safe<span className="brand-accent">exec</span></span>
          <span className="brand-beta">BETA</span>
        </a>
        <div className="nav-section-label">WORKSPACE</div>
        <button className={`nav-link ${activeView === "problems" ? "nav-link-active" : ""}`} onClick={() => { setActiveView("problems"); setSelectedId(""); setSelectedProblem(null); }}>
          <LayoutDashboard size={17} /> <span>Explore problems</span>
          <span className="nav-count">{problems.length}</span>
        </button>
        <button className={`nav-link ${activeView === "solved" ? "nav-link-active" : ""}`} onClick={() => { setActiveView("solved"); setSelectedId(""); setSelectedProblem(null); }}>
          <CheckCircle2 size={17} /> <span>Solved by you</span>
          <span className="nav-count">{solvedCount}</span>
        </button>
        <button className={`nav-link ${activeView === "profile" ? "nav-link-active" : ""}`} onClick={() => setActiveView("profile")}>
          <Trophy size={17} /> <span>Your profile</span>
        </button>
        <div className="sidebar-divider" />
        <div className="nav-section-label">YOUR PROGRESS</div>
        <div className="sidebar-progress">
          <div className="progress-ring-wrap">
            <svg viewBox="0 0 52 52" className="progress-ring" aria-label={`${progress}% complete`}>
              <circle className="progress-track" cx="26" cy="26" r="22" />
              <circle className="progress-value" cx="26" cy="26" r="22" style={{ strokeDashoffset: 138.23 * (1 - progress / 100) }} />
            </svg>
            <span>{progress}%</span>
          </div>
          <div>
            <div className="progress-title">{solvedCount} of {problems.length}</div>
            <div className="progress-caption">problems completed</div>
          </div>
        </div>
        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={16} /></div>
          <p>Small steps add up.<br /><strong>Keep your streak alive.</strong></p>
        </div>
        <div className="profile-card">
          <div className="avatar">{userEmail.slice(0, 1).toUpperCase()}</div>
          <div className="profile-copy">
            <span className="profile-name">{profile?.firstName || userEmail.split("@")[0]}</span>
            <span className="profile-role">{profile?.role || "Learner"} account</span>
          </div>
          <button className="icon-button logout-button" title="Sign out" onClick={handleLogout}><LogOut size={16} /></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{activeView === "profile" ? "Your profile" : activeView === "solved" ? "Solved problems" : selectedProblem ? "Problem workspace" : "Problem library"}</strong></div>
          <div className="topbar-actions">
            <div className="streak-pill"><Flame size={15} fill="currentColor" /> <span>Practice makes progress</span></div>
            <button className="help-button" title="Help"><CircleHelp size={17} /></button>
            <button className="avatar avatar-small avatar-button" title="Open profile" onClick={() => setActiveView("profile")}>{(profile?.firstName || userEmail).slice(0, 1).toUpperCase()}</button>
          </div>
        </header>

        <div className="content-area">
          {error && (
            <div className="notice notice-error">
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button>
            </div>
          )}
          {activeView === "problems" && !selectedProblem && (
            <section className="welcome-banner">
              <div className="welcome-copy">
                <div className="eyebrow"><span className="eyebrow-dot" /> YOUR DAILY PRACTICE</div>
                <h1>Make today a little<br /><span>more productive.</span></h1>
                <p>Build your problem-solving muscle, one challenge at a time.</p>
                <button className="primary-button" onClick={() => document.getElementById("problem-library")?.scrollIntoView({ behavior: "smooth" })}>Explore all challenges <ArrowRight size={16} /></button>
              </div>
              <div className="welcome-art" aria-hidden="true">
                <div className="art-glow" />
                <div className="art-card art-card-back"><span>01</span><span>function solve() {'{'}</span><span className="art-code-indent">return <b>success</b>;</span><span>{'}'}</span></div>
                <div className="art-card art-card-front"><div><span className="art-dot art-dot-red" /><span className="art-dot art-dot-yellow" /><span className="art-dot art-dot-green" /></div><div className="art-line art-line-long" /><div className="art-line art-line-medium" /><div className="art-line art-line-short" /><div className="art-check"><Check size={17} /></div></div>
                <div className="art-sparkle"><Zap size={18} fill="currentColor" /></div>
              </div>
              <div className="banner-decoration">SE<span>.</span></div>
            </section>
          )}

          {activeView !== "profile" && <section className="stats-grid">
            <StatCard icon={<FileCode2 size={17} />} label="Total challenges" value={problems.length} detail="Ready when you are" color="purple" />
            <StatCard icon={<CheckCircle2 size={17} />} label="Completed" value={solvedCount} detail={problems.length ? `${progress}% of your library` : "Start your first challenge"} color="green" />
            <StatCard icon={<Trophy size={17} />} label="Your next milestone" value={solvedCount < 5 ? `${Math.max(0, 5 - solvedCount)} to go` : "Unlocked"} detail="Solve 5 challenges" color="amber" />
          </section>}

          {activeView === "profile" ? (
            <ProfileDashboard
              profile={profile}
              submissions={submissions}
              solvedProblems={problems.filter((problem) => solvedIds.includes(problem._id))}
              isLoading={isLoading}
              onOpenProblem={(problemId) => { setActiveView("problems"); setSelectedId(problemId); }}
            />
          ) : selectedProblem ? (
            <section className="workspace-section">
              <div className="workspace-heading">
                <button className="back-button" onClick={() => { setSelectedId(""); setSelectedProblem(null); setConsoleOpen(false); }}>
                  <ArrowLeft size={16} /> Back to challenges
                </button>
                <div className="workspace-heading-right"><span className="secure-label"><ShieldCheck size={14} /> Safe execution</span></div>
              </div>
              <div className="workspace-layout">
                <div className="problem-panel">
                  {isLoadingProblem ? (
                    <div className="loading-state"><LoaderCircle className="spin" size={22} /> Loading challenge…</div>
                  ) : (
                    <>
                      <div className="problem-title-row">
                        <div>
                          <div className="problem-kicker">CHALLENGE <span>/{String(problems.findIndex((item) => item._id === selectedId) + 1).padStart(2, "0")}</span></div>
                          <h1 className="problem-title">{selectedProblem.title}</h1>
                        </div>
                        {solvedIds.includes(selectedProblem._id) && <span className="solved-badge"><CheckCircle2 size={14} /> Solved</span>}
                      </div>
                      <div className="problem-meta">
                        <span className={`difficulty-badge ${difficultyStyles[selectedProblem.difficulty] || ""}`}>{selectedProblem.difficulty}</span>
                        <span className="tag-badge">{selectedProblem.tags}</span>
                      </div>
                      <div className="panel-tabs"><span className="panel-tab active-tab">Description</span><span className="panel-tab-muted"><Terminal size={14} /> Examples</span></div>
                      <div className="problem-description">
                        <p>{selectedProblem.description}</p>
                        {!!selectedProblem.visibleTestCases?.length && (
                          <div className="examples-list">
                            {selectedProblem.visibleTestCases.map((test, index) => (
                              <div className="example-card" key={`${index}-${test.input}`}>
                                <div className="example-title">Example {index + 1}</div>
                                <div className="example-row"><span>Input</span><code>{test.input}</code></div>
                                <div className="example-row"><span>Output</span><code>{test.output}</code></div>
                                {test.explanation && <p className="example-explanation">{test.explanation}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="problem-help-actions">
                        <button className="problem-help-button" onClick={openProblemAssistant}><MessageCircle size={15} /> Ask about this problem</button>
                        <a
                          className="problem-help-button video-help-button"
                          href={getVideoUrl(selectedProblem)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Play size={14} /> {selectedProblem.videoSolution ? "Watch video solution" : "Find a video walkthrough"}
                        </a>
                      </div>
                      <div className="problem-footer"><span><ShieldCheck size={14} /> Hidden tests keep it fair</span><span>{selectedProblem.visibleTestCases?.length || 0} examples</span></div>
                    </>
                  )}
                </div>

                <div className="editor-panel">
                  <div className="editor-toolbar">
                    <div className="editor-file"><span className="file-icon"><Code2 size={14} /></span><span>solution</span><span className="file-extension">.{language === "python" ? "py" : language === "javascript" ? "js" : language}</span></div>
                    <label className="language-select-wrap">
                      <select value={language} onChange={(event) => changeLanguage(event.target.value)} aria-label="Programming language">
                        {languageOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
                      </select>
                      <ChevronDown size={14} />
                    </label>
                  </div>
                  <div className="editor-body">
                    <div className="line-numbers" aria-hidden="true">{Array.from({ length: Math.max(12, code.split("\n").length) }, (_, index) => <span key={index}>{index + 1}</span>)}</div>
                    <textarea
                      className="code-editor"
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      spellCheck="false"
                      aria-label="Code editor"
                      placeholder="// Write your solution here…"
                    />
                  </div>
                  <div className="editor-status"><span><span className="status-dot" /> Ready</span><span>UTF-8 <span className="status-separator">·</span> {languageOptions.find((item) => item.value === language)?.label}</span></div>
                  {consoleOpen && (
                    <div className="console-panel">
                      <div className="console-heading">
                        <div><Terminal size={15} /><span>{isRunning ? "Running your code…" : "Run results"}</span></div>
                        <button className="icon-button" onClick={() => setConsoleOpen(false)} title="Close output"><X size={16} /></button>
                      </div>
                      <div className="console-content">
                        {isRunning && <div className="console-loading"><LoaderCircle className="spin" size={17} /> Checking your solution…</div>}
                        {!isRunning && consoleError && <div className="console-error">{consoleError}</div>}
                        {!isRunning && consoleResults && <ExecutionResults results={consoleResults} mode={runMode} />}
                        {!isRunning && !consoleError && !consoleResults && <span className="muted-copy">Your output will appear here.</span>}
                      </div>
                    </div>
                  )}
                  <div className="editor-actions">
                    <span className="run-hint"><Command size={13} /> Ready to test?</span>
                    <div className="action-buttons">
                      <button className="run-button" disabled={isRunning} onClick={() => executeCode("run")}>
                        {isRunning && runMode === "run" ? <LoaderCircle className="spin" size={15} /> : <Play size={14} fill="currentColor" />} Run
                      </button>
                      <button className="submit-button" disabled={isRunning} onClick={() => executeCode("submit")}>
                        {isRunning && runMode === "submit" ? <LoaderCircle className="spin" size={15} /> : <Zap size={14} fill="currentColor" />} Submit solution
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <ProblemAssistant
                open={chatOpen}
                problemTitle={selectedProblem.title}
                messages={chatMessages}
                isSending={chatBusy}
                error={chatError}
                onClose={() => setChatOpen(false)}
                onSend={sendChatMessage}
              />
            </section>
          ) : (
            <section className="problem-library" id="problem-library">
              <div className="library-heading">
                <div>
                  <div className="eyebrow library-eyebrow"><span className="eyebrow-dot" /> THE PROBLEM SET</div>
                  <h2>{activeView === "solved" ? "Your solved challenges" : "Choose a challenge"}</h2>
                  <p>{activeView === "solved" ? "Look at how far you’ve come." : "A good challenge is the start of something great."}</p>
                </div>
                <div className="library-count"><span className="count-number">{filteredProblems.length.toString().padStart(2, "0")}</span><span>CHALLENGES</span></div>
              </div>
              <div className="library-toolbar">
                <label className="search-field">
                  <Search size={16} />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search challenges or topics…" />
                  {search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={14} /></button>}
                </label>
                <div className="filter-wrap"><Filter size={15} /><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter by difficulty">
                  <option value="all">All levels</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                </select><ChevronDown size={14} /></div>
                <button className="sort-button" title="Sort by title"><ArrowDownUp size={15} /><span>Sort</span></button>
              </div>
              <div className="problem-table">
                <div className="table-header"><span>CHALLENGE</span><span>TOPIC</span><span>DIFFICULTY</span><span>STATUS</span><span /></div>
                {isLoading ? (
                  <div className="empty-state"><LoaderCircle className="spin" size={22} /><span>Finding your challenges…</span></div>
                ) : filteredProblems.length ? filteredProblems.map((problem, index) => (
                  <button className="problem-row" key={problem._id} onClick={() => { setSelectedId(problem._id); setActiveView("problems"); }}>
                    <span className="challenge-cell"><span className="row-index">{String(index + 1).padStart(2, "0")}</span><span className="challenge-name">{problem.title}</span></span>
                    <span><span className="topic-pill">{problem.tags}</span></span>
                    <span><span className={`difficulty-badge ${difficultyStyles[problem.difficulty] || ""}`}>{problem.difficulty}</span></span>
                    <span>{solvedIds.includes(problem._id) ? <span className="row-solved"><CheckCircle2 size={15} /> Solved</span> : <span className="row-unsolved">Not started</span>}</span>
                    <span className="row-arrow"><ArrowRight size={16} /></span>
                  </button>
                )) : (
                  <div className="empty-state"><Search size={22} /><span>{problems.length ? "No challenges match these filters." : "No challenges found. Check that the backend is running and has problems."}</span></div>
                )}
              </div>
              <div className="library-footer"><span><ShieldCheck size={14} /> Code is checked against hidden test cases</span><button onClick={loadDashboard}>Refresh list <ArrowRight size={14} /></button></div>
            </section>
          )}
          <footer className="page-footer"><span>© 2026 SafeExec</span><span>Think clearly. Code confidently.</span><span>Your next challenge is waiting</span></footer>
        </div>
      </main>
    </div>
  );
}

function StatCard({ icon, label, value, detail, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon stat-${color}`}>{icon}</div>
      <div className="stat-copy"><span className="stat-label">{label}</span><span className="stat-value">{value}</span><span className="stat-detail">{detail}</span></div>
      <div className={`stat-accent accent-${color}`} />
    </div>
  );
}

function ExecutionResults({ results, mode }) {
  if (mode === "submit" && !Array.isArray(results)) {
    const accepted = results?.status === "accepted";
    return (
      <div className={`submission-result ${accepted ? "result-accepted" : "result-failed"}`}>
        {accepted ? <CheckCircle2 size={19} /> : <X size={19} />}
        <div><strong>{accepted ? "Accepted — nice work!" : `Solution ${results?.status || "not accepted"}`}</strong>
          <span>{results?.testCasesPassed ?? 0} / {results?.testCasesTotal ?? 0} test cases passed</span>
          {results?.errorMessage && <code>{results.errorMessage}</code>}
          {results?.runtime != null && <span>Runtime {results.runtime} s <span className="status-separator">·</span> Memory {results.memory} KB</span>}
        </div>
      </div>
    );
  }
  const cases = Array.isArray(results) ? results : [];
  return (
    <div className="test-results">
      {cases.map((test, index) => {
        const passed = test.status_id === 3;
        return (
          <div className="test-result" key={test.token || index}>
            <div className="test-result-heading">{passed ? <CheckCircle2 size={15} /> : <X size={15} />}<strong>Example {index + 1}</strong><span className={passed ? "case-pass" : "case-fail"}>{test.status?.description || (passed ? "Accepted" : "Failed")}</span></div>
            <div className="test-result-output"><span>Output</span><code>{test.stdout ?? test.stderr ?? "No output"}</code></div>
          </div>
        );
      })}
      {!cases.length && <span className="muted-copy">No test results returned.</span>}
    </div>
  );
}

function AuthScreen({ mode, setMode, onSubmit, busy, error }) {
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <header className="auth-topbar">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark"><Code2 size={20} strokeWidth={2.6} /></span><span>safe<span className="brand-accent">exec</span></span><span className="brand-beta">BETA</span>
        </a>
        <span className="auth-top-note"><ShieldCheck size={15} /> A focused space to get better</span>
      </header>
      <main className="auth-layout">
        <section className="auth-pitch">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR NEXT LEVEL STARTS HERE</div>
          <h1>Think clearly.<br /><span>Code confidently.</span></h1>
          <p>A calmer, smarter space to practice coding challenges and build skills that stick.</p>
          <div className="auth-feature-list">
            <div><span className="feature-icon"><Terminal size={17} /></span><span><strong>Practice in your flow</strong><small>Work through challenges at your pace.</small></span></div>
            <div><span className="feature-icon feature-icon-green"><ShieldCheck size={17} /></span><span><strong>Get meaningful feedback</strong><small>Test your solution against real cases.</small></span></div>
            <div><span className="feature-icon feature-icon-amber"><Trophy size={17} /></span><span><strong>See your progress</strong><small>Celebrate every problem you solve.</small></span></div>
          </div>
          <div className="auth-code-card"><div className="auth-code-header"><span><span className="art-dot art-dot-red" /><span className="art-dot art-dot-yellow" /><span className="art-dot art-dot-green" /></span><span>your-next-chapter.js</span><span className="auth-code-status"><span className="footer-status-dot" /> ready</span></div><div className="auth-code-lines"><span><i>01</i> <b>const</b> progress = <em>new Journey()</em>;</span><span><i>02</i> progress.start(<strong>"today"</strong>);</span><span><i>03</i> <span className="code-comment">// one challenge at a time</span></span></div></div>
        </section>
        <section className="auth-card">
          <div className="auth-card-top"><div className="auth-card-mark"><Code2 size={19} /></div><span className="auth-welcome-tag">{isRegister ? "LET'S GET STARTED" : "WELCOME BACK"}</span></div>
          <h2>{isRegister ? "Create your account" : "Sign in to SafeExec"}</h2>
          <p className="auth-subtitle">{isRegister ? "Your next breakthrough is just a challenge away." : "Pick up right where your curiosity left off."}</p>
          <form onSubmit={onSubmit} className="auth-form">
            {isRegister && (
              <div className="name-fields">
                <label className="form-field"><span>First name</span><input name="firstName" required minLength={3} maxLength={20} placeholder="Alex" autoComplete="given-name" /></label>
                <label className="form-field"><span>Last name <small>OPTIONAL</small></span><input name="lastName" minLength={3} maxLength={20} placeholder="Morgan" autoComplete="family-name" /></label>
              </div>
            )}
            <label className="form-field"><span>Email address</span><input name="emailId" type="email" required placeholder="you@example.com" autoComplete="email" /></label>
            <label className="form-field"><span>Password</span><div className="password-input"><input name="password" type={showPassword ? "text" : "password"} required minLength={8} placeholder="At least 8 characters" autoComplete={isRegister ? "new-password" : "current-password"} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            {error && <div className="auth-error"><CircleHelp size={15} /><span>{error}</span></div>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? <><LoaderCircle className="spin" size={17} /> Please wait…</> : <>{isRegister ? "Create your account" : "Sign in"} <ArrowRight size={16} /></>}</button>
          </form>
          <div className="auth-switch">{isRegister ? "Already have an account?" : "New to SafeExec?"}<button onClick={() => setMode(isRegister ? "login" : "register")}>{isRegister ? "Sign in" : "Create an account"}</button></div>
          <div className="auth-privacy"><ShieldCheck size={14} /><span>Your code and account stay yours.</span></div>
        </section>
      </main>
      <footer className="auth-footer"><span>© 2026 SafeExec</span><span>Made for curious minds.</span><span><ShieldCheck size={12} /> Secure sign-in</span></footer>
    </div>
  );
}

export default App;
