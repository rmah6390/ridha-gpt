import { useEffect, useRef, useState } from 'react';
import profile from './data/resume.json';
import { profileAnswer } from './lib/profileAnswers.mjs';
import { cleanHistory } from './lib/conversation.mjs';
import { plainResumeSpelling } from './lib/resumeSpelling.mjs';

const prompts = [
  { title: 'Professional background', detail: 'A quick introduction', mark: '↗', question: 'Give me a brief summary of Ridha.' },
  { title: 'Technical skills', detail: 'AWS, AI, software & systems', mark: '</>', question: 'What are Ridha’s strongest technical skills?' },
  { title: 'Featured projects', detail: 'Ridha-GPT & Safefier', mark: '◇', question: 'What projects has Ridha built?' },
  { title: 'Work experience', detail: 'Maximus, GMU & earlier roles', mark: '▥', question: 'Tell me about Ridha’s work experience.' }
];

function AnswerText({ content }) {
  return String(content).split(/(https?:\/\/[^\s<>]+|[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,})/g).map((part, i) => {
    if (/^https?:\/\//i.test(part)) {
      const clean = part.replace(/[.,)\];!?]+$/, '');
      return <span key={i}><a href={clean} target="_blank" rel="noopener noreferrer">{clean}</a>{part.slice(clean.length)}</span>;
    }
    if (/^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(part)) return <a key={i} href={'mailto:' + part}>{part}</a>;
    return <span key={i}>{part}</span>;
  });
}

export default function App() {
  const embedded = new URLSearchParams(window.location.search).get('embed') === '1';
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null);
  const active = useRef(null);
  const bottom = useRef(null);
  const field = useRef(null);
  const copyTimer = useRef(null);

  useEffect(() => { if (messages.length || loading) bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, loading]);
  useEffect(() => () => { active.current?.abort(); clearTimeout(copyTimer.current); }, []);

  async function ask(value) {
    const question = (value ?? input).trim();
    if (!question || question.length > 600 || active.current) return;
    const history = cleanHistory(messages);
    const startedAt = performance.now();
    const controller = new AbortController();
    active.current = controller;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setLoading(true);
    const timeout = setTimeout(() => controller.abort('timeout'), 20000);
    let reply;
    try {
      const result = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history }), signal: controller.signal
      });
      if (result.status === 429) {
        reply = { content: profileAnswer(question, profile, history), mode: 'profile', rateLimited: true };
      } else {
        if (!result.ok) throw new Error('Unavailable');
        const data = await result.json();
        if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('Empty response');
        reply = { content: data.answer, mode: data.mode === 'profile' ? 'profile' : 'ai' };
      }
    } catch {
      // The public profile is also bundled locally, so static hosting/network failures
      // never leave a recruiter staring at infrastructure errors.
      reply = { content: profileAnswer(question, profile, history), mode: 'profile' };
    } finally {
      clearTimeout(timeout);
      // Keep a short, visible loading transition even for very fast profile responses.
      const remaining = 650 - (performance.now() - startedAt);
      if (active.current === controller && remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
      if (active.current === controller) {
        active.current = null;
        setMessages(prev => [...prev, { role: 'assistant', ...reply, content: plainResumeSpelling(reply.content) }]);
        setLoading(false);
        field.current?.focus({ preventScroll: true });
      }
    }
  }

  function reset() {
    const pending = active.current;
    active.current = null;
    pending?.abort();
    clearTimeout(copyTimer.current);
    setMessages([]); setInput(''); setLoading(false); setCopied(null);
    field.current?.focus();
  }

  async function copy(text, i) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(i);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1800);
    } catch { setCopied(null); }
  }

  return (
    <div className={embedded ? "app-shell is-embedded" : "app-shell"}>
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Ridha GPT home">
          <span className="brand-mark">R.</span><span>Ridha-GPT<small>Personal assistant</small></span>
        </a>
        <button className="new-chat" onClick={reset}><span aria-hidden="true">＋</span> New conversation</button>
        <div className="sidebar-section">
          <p className="section-label">Explore</p>
          {prompts.map(p => <button className="nav-item" key={p.title} onClick={() => ask(p.question)} disabled={loading}><span className="nav-mark" aria-hidden="true">{p.mark}</span>{p.title}<span className="nav-arrow" aria-hidden="true">↗</span></button>)}
        </div>
        <div className="sidebar-bottom">
          <div className="profile"><span className="avatar">RM</span><div><strong>Ridha Mahmood</strong><small>Software & systems engineering</small></div></div>
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer">GitHub <span>↗</span></a>
          <a href={profile.links.linkedin_full} target="_blank" rel="noopener noreferrer">LinkedIn <span>↗</span></a>
          <a href={'mailto:' + profile.contact.email}>Email Ridha <span>↗</span></a>
          <a href={profile.links.resume} target="_blank" rel="noopener noreferrer">Resume PDF <span>↗</span></a>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">R.</span> Ridha-GPT</div>
          <span className="desktop-title">Portfolio assistant</span>
          <div className="top-actions">
            <button className="mobile-reset" onClick={reset} aria-label="New conversation">＋</button>
            <a className="top-link" href={profile.links.linkedin_full} target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
            <a className="contact-btn" href={'mailto:' + profile.contact.email}>Get in touch <span aria-hidden="true">↗</span></a>
          </div>
        </header>

        <div className={'conversation ' + (!messages.length ? 'is-empty' : '')}>
          {!messages.length ? (
            <section className="welcome">
              <div className="welcome-mark" aria-hidden="true">R<span>.</span></div>
              <h1>{embedded ? "Ask me about Ridha." : "What would you like to know?"}</h1>
              <p>{embedded ? "Explore her experience, projects, and skills." : "Ask me anything about Ridha’s experience, projects, and technical skills."}</p>
              <p className="education-line">George Mason University <span aria-hidden="true">·</span> Expected graduation: Spring 2027</p>
              
              <div className="prompt-grid">
                {prompts.map(p => <button key={p.title} className="prompt-card" onClick={() => ask(p.question)} disabled={loading}>
                  <span className="prompt-mark" aria-hidden="true">{p.mark}</span><span className="prompt-text"><strong>{p.title}</strong><span>{p.detail}</span></span><span className="prompt-arrow" aria-hidden="true">↗</span>
                </button>)}
              </div>
            </section>
          ) : (
            <section className="messages" role="log" aria-label="Conversation" aria-live="polite">
              {messages.map((m, i) => <article className={'message ' + m.role} key={i}>
                {m.role === 'assistant' && <span className="message-avatar" aria-hidden="true">R.</span>}
                <div className="message-inner">
                  <div className="message-name">{m.role === 'user' ? 'You' : 'Ridha-GPT'}{m.mode === 'profile' && <span className="mode-label">Profile answer</span>}</div>
                  {m.rateLimited && <p className="rate-notice">Live AI is taking a short break. You can still explore Ridha’s profile here.</p>}
                  <div className="message-content"><AnswerText content={m.content}/></div>
                  {m.role === 'assistant' && <button className="copy-button" onClick={() => copy(m.content, i)} aria-label="Copy answer">{copied === i ? '✓ Copied' : '▢ Copy'}</button>}
                </div>
              </article>)}
              {loading && <article className="message assistant"><span className="message-avatar" aria-hidden="true">R.</span><div><div className="message-name">Ridha-GPT</div><div className="thinking" role="status"><i/><i/><i/><span>Thinking…</span></div></div></article>}
            </section>
          )}
          <div ref={bottom}/>
        </div>

        <footer className="composer-area">
          <form className="composer" onSubmit={e => { e.preventDefault(); ask(); }}>
            <label htmlFor="question" className="sr-only">Ask a question about Ridha</label>
            <input ref={field} id="question" placeholder="Ask anything about Ridha…" value={input} onChange={e => setInput(e.target.value)} maxLength={600} autoComplete="off" />
            <button type="submit" className="send" disabled={loading || !input.trim()} aria-label="Send question"><span>Send</span><span aria-hidden="true">↑</span></button>
          </form>
          {embedded ? <div className="embedded-footer"><button type="button" className="embedded-reset" onClick={reset}><span aria-hidden="true">＋</span> New conversation</button><span>Confirm important details with Ridha.</span></div> : <p className="footnote">Confirm important details directly with Ridha. <span className="mobile-github"><a href={profile.links.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a> · <a href={profile.links.resume} target="_blank" rel="noopener noreferrer">Resume ↗</a></span></p>}
        </footer>
      </main>
    </div>
  );
}
