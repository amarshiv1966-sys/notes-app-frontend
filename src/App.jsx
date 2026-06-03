import { useEffect, useState, useRef } from "react";
import API from "./api";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [search, setSearch] = useState("");
  const [notesLoading, setNotesLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const saveTimer = useRef(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("userInfo");
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); }
      catch { localStorage.removeItem("userInfo"); }
    }
  }, []);

  useEffect(() => {
    if (user) getNotes();
  }, [user]);

  useEffect(() => {
    if (!user || (!title && !subject && !content)) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (title.trim() && subject.trim() && content.trim()) saveNote(true);
    }, 1500);
    return () => clearTimeout(saveTimer.current);
  }, [title, subject, content]);

  const getNotes = async (query = "") => {
    setNotesLoading(true);
    try {
      const url = query ? `/notes/search/${encodeURIComponent(query)}` : "/notes";
      const res = await API.get(url);
      setNotes(res.data);
    } catch (error) {
      if (error.response?.status === 401) handleAuthError();
    } finally {
      setNotesLoading(false);
    }
  };

  const handleAuthError = () => {
    localStorage.removeItem("userInfo");
    setUser(null);
    setNotes([]);
    setSelectedNote(null);
  };

  const signup = async () => {
    setAuthError("");
    if (!name.trim() || !email.trim() || !password.trim()) {
      setAuthError("Please fill all fields"); return;
    }
    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters"); return;
    }
    setAuthLoading(true);
    try {
      const res = await API.post("/users/signup", { name, email, password });
      localStorage.setItem("userInfo", JSON.stringify(res.data));
      setUser(res.data);
      clearAuthForm();
    } catch (error) {
      setAuthError(error.response?.data?.message || "Signup failed. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const login = async () => {
    setAuthError("");
    if (!email.trim() || !password.trim()) {
      setAuthError("Please enter email and password"); return;
    }
    setAuthLoading(true);
    try {
      const res = await API.post("/users/login", { email, password });
      localStorage.setItem("userInfo", JSON.stringify(res.data));
      setUser(res.data);
      clearAuthForm();
    } catch (error) {
      setAuthError(error.response?.data?.message || "Login failed. Check your credentials.");
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("userInfo");
    setUser(null); setNotes([]); setSelectedNote(null);
    setTitle(""); setSubject(""); setContent("");
  };

  const clearAuthForm = () => {
    setName(""); setEmail(""); setPassword(""); setAuthError("");
  };

  const selectNote = (note) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSelectedNote(note);
    setTitle(note.title); setSubject(note.subject); setContent(note.content);
    setSaveStatus("idle"); setDeleteConfirm(false);
    if (window.innerWidth < 800) setSidebarOpen(false);
  };

  const newNote = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSelectedNote(null);
    setTitle(""); setSubject(""); setContent("");
    setSaveStatus("idle"); setDeleteConfirm(false);
    if (window.innerWidth < 800) setSidebarOpen(false);
  };

  const saveNote = async (isAuto = false) => {
    if (!title.trim() || !subject.trim() || !content.trim()) {
      if (!isAuto) setSaveStatus("error");
      return;
    }
    setSaveStatus("saving");
    try {
      if (selectedNote) {
        const res = await API.put(`/notes/${selectedNote._id}`, { title, subject, content });
        setSelectedNote(res.data.note);
      } else {
        const res = await API.post("/notes", { title, subject, content });
        setSelectedNote(res.data.note);
      }
      setSaveStatus("saved");
      getNotes(search);
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (error) {
      setSaveStatus("error");
      if (error.response?.status === 401) handleAuthError();
    }
  };

  const deleteNote = async () => {
    if (!selectedNote) return;
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      setTimeout(() => setDeleteConfirm(false), 3000);
      return;
    }
    try {
      await API.delete(`/notes/${selectedNote._id}`);
      setSelectedNote(null);
      setTitle(""); setSubject(""); setContent("");
      setDeleteConfirm(false);
      getNotes(search);
    } catch (error) {
      if (error.response?.status === 401) handleAuthError();
    }
  };

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    clearTimeout(handleSearch._debounce);
    handleSearch._debounce = setTimeout(() => getNotes(val), 300);
  };

  const getInitials = (name) =>
    name ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) : "?";

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const diff = Date.now() - d;
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    if (diff < 604800000) return d.toLocaleDateString("en-US", { weekday: "short" });
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const SaveIndicator = () => {
    if (saveStatus === "saving") return <span className="save-indicator saving">Saving…</span>;
    if (saveStatus === "saved") return <span className="save-indicator saved">✓ Saved</span>;
    if (saveStatus === "error") return <span className="save-indicator error">Fill all fields to save</span>;
    return null;
  };

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-bg" />
        <div className="auth-card">
          <div className="auth-logo">
            <div className="auth-logo-icon">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <rect width="28" height="28" rx="8" fill="#FFD60A" />
                <path d="M8 10h12M8 14h8M8 18h10" stroke="#1d1d1f" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <span className="auth-logo-text">Notes</span>
          </div>

          <h1 className="auth-heading">
            {authMode === "login" ? "Welcome back" : "Create account"}
          </h1>
          <p className="auth-sub">
            {authMode === "login" ? "Sign in to access your notes" : "Start capturing your thoughts"}
          </p>

          <div className="auth-tabs">
            <button className={authMode === "login" ? "active" : ""}
              onClick={() => { setAuthMode("login"); setAuthError(""); }}>Sign in</button>
            <button className={authMode === "signup" ? "active" : ""}
              onClick={() => { setAuthMode("signup"); setAuthError(""); }}>Sign up</button>
          </div>

          {authMode === "signup" && (
            <div className="input-group">
              <label>Full name</label>
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && signup()}
              />
            </div>
          )}

          <div className="input-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (authMode === "login" ? login() : signup())}
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              placeholder={authMode === "signup" ? "At least 6 characters" : "Your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (authMode === "login" ? login() : signup())}
            />
          </div>

          {authError && <div className="auth-error">{authError}</div>}

          <button className="primary-btn" onClick={authMode === "login" ? login : signup}
            disabled={authLoading}>
            {authLoading ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}
          </button>

          <p className="auth-switch">
            {authMode === "login" ? "No account? " : "Have an account? "}
            <button className="link-btn"
              onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthError(""); }}>
              {authMode === "login" ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-header">
          <div className="user-info">
            <div className="avatar">{getInitials(user.name)}</div>
            <div className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="note-count">{notes.length} {notes.length === 1 ? "note" : "notes"}</span>
            </div>
          </div>
          <div className="header-actions">
            <button className="icon-btn new-btn" onClick={newNote} title="New note">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 3.75v10.5M3.75 9h10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
            <button className="icon-btn logout-icon-btn" onClick={logout} title="Sign out">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M6.75 15.75H3.75a1.5 1.5 0 01-1.5-1.5V3.75a1.5 1.5 0 011.5-1.5h3M12 12.75L15.75 9 12 5.25M15.75 9H6.75"
                  stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        <div className="search-wrap">
          <svg className="search-icon" width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M9.5 9.5L12.5 12.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input className="search-input" type="text" placeholder="Search notes…"
            value={search} onChange={handleSearch} />
          {search && (
            <button className="search-clear" onClick={() => { setSearch(""); getNotes(""); }}>×</button>
          )}
        </div>

        <div className="notes-list">
          {notesLoading ? (
            <div className="loading-notes">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton" />)}
            </div>
          ) : notes.length === 0 ? (
            <div className="empty-state">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" opacity="0.3">
                <rect x="6" y="4" width="20" height="24" rx="3" stroke="currentColor" strokeWidth="1.5" />
                <path d="M11 11h10M11 16h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <p>{search ? "No notes match your search" : "No notes yet"}</p>
              {!search && <button className="create-first" onClick={newNote}>Create your first note</button>}
            </div>
          ) : (
            notes.map((note) => (
              <div className={`note-item ${selectedNote?._id === note._id ? "selected" : ""}`}
                key={note._id} onClick={() => selectNote(note)}>
                <div className="note-item-header">
                  <h3 className="note-item-title">{note.title}</h3>
                  <span className="note-item-date">{formatDate(note.updatedAt)}</span>
                </div>
                <p className="note-item-subject">{note.subject}</p>
                <p className="note-item-preview">
                  {note.content.slice(0, 80)}{note.content.length > 80 ? "…" : ""}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>

      <main className="editor">
        <div className="editor-toolbar">
          <button className="icon-btn sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M2.25 4.5h13.5M2.25 9h13.5M2.25 13.5h13.5"
                stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          <SaveIndicator />

          <div className="toolbar-right">
            <button className="toolbar-btn save-btn" onClick={() => saveNote(false)}
              disabled={saveStatus === "saving"}>
              {saveStatus === "saving" ? "Saving…" : selectedNote ? "Save" : "Create note"}
            </button>
            {selectedNote && (
              <button className={`toolbar-btn delete-btn ${deleteConfirm ? "confirm" : ""}`}
                onClick={deleteNote}>
                {deleteConfirm ? "Tap again to confirm" : "Delete"}
              </button>
            )}
          </div>
        </div>

        {title || subject || content || !selectedNote ? (
          <div className="editor-body">
            <input className="title-input" type="text" placeholder="Note title"
              value={title} onChange={(e) => setTitle(e.target.value)} />
            <input className="subject-input" type="text" placeholder="Subject or tag"
              value={subject} onChange={(e) => setSubject(e.target.value)} />
            <div className="divider" />
            <textarea className="content-editor" placeholder="Start writing…"
              value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
        ) : (
          <div className="editor-empty">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" opacity="0.2">
              <rect x="8" y="6" width="32" height="36" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M16 18h16M16 24h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <p>Select a note or create a new one</p>
            <button className="create-first" onClick={newNote}>New note</button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;