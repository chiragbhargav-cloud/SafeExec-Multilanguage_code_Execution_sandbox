import { useEffect, useRef, useState } from "react";
import { Bot, LoaderCircle, MessageCircle, Send, Sparkles, X } from "lucide-react";

const suggestedQuestions = [
  "Explain this problem simply",
  "Give me a small hint",
  "How should I approach it?",
];

export default function ProblemAssistant({ open, problemTitle, messages, isSending, error, onClose, onSend }) {
  const [question, setQuestion] = useState("");
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isSending, error, open]);

  if (!open) return null;

  function submitQuestion(event) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isSending) return;
    setQuestion("");
    onSend(trimmed);
  }

  return (
    <aside className="chat-drawer" aria-label="Problem assistant">
      <header className="chat-header">
        <span className="chat-brand-icon"><Bot size={19} /></span>
        <div className="chat-header-copy"><strong>SafeExec assistant</strong><span><i /> Here for this problem</span></div>
        <button className="chat-close-button" onClick={onClose} aria-label="Close assistant"><X size={17} /></button>
      </header>
      <div className="chat-problem-context"><MessageCircle size={14} /><span>Discussing <strong>{problemTitle}</strong></span></div>
      <div className="chat-feed" ref={feedRef} role="log" aria-live="polite">
        {messages.map((message, index) => (
          <div className={`chat-message chat-${message.role}`} key={`${message.role}-${index}`}>
            {message.role === "assistant" && <span className="chat-message-avatar"><Sparkles size={12} /></span>}
            <div className="chat-message-bubble">{message.text}</div>
          </div>
        ))}
        {messages.length <= 1 && (
          <div className="chat-suggestions">
            <span>Try asking</span>
            {suggestedQuestions.map((suggestion) => (
              <button key={suggestion} disabled={isSending} onClick={() => onSend(suggestion)}>{suggestion}</button>
            ))}
          </div>
        )}
        {isSending && <div className="chat-thinking"><LoaderCircle className="spin" size={14} /> Thinking through it…</div>}
        {error && <div className="chat-error">{error}</div>}
      </div>
      <form className="chat-composer" onSubmit={submitQuestion}>
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Ask a question about this problem…"
          rows={2}
          maxLength={2000}
          disabled={isSending}
          aria-label="Ask the problem assistant"
        />
        <div><span>Enter to send · Shift + Enter for a new line</span><button type="submit" disabled={!question.trim() || isSending} aria-label="Send message"><Send size={15} /></button></div>
      </form>
    </aside>
  );
}
