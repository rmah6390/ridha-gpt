// Keep each request bounded and never let client-provided history impersonate a system instruction.
export function cleanHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-6).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, m.role === 'user' ? 600 : 1200) }));
}

export function isFollowUp(question) {
  const q = String(question).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\bm\s+ore\b/g, 'more').replace(/\s+/g,' ').trim();
  return /^(?:(?:and|but|ok|okay|so)\s+)*(?:what more|what else|tell me more|more about|more detail|anything else|can you elaborate|can you explain more|elaborate|expand on|go into more detail|why (?:is|does) (?:that|it)|how did she (?:do|achieve|build) (?:that|it))\b/.test(q) || /^(?:about her|about ridha|what about her|what about ridha)$/.test(q);
}

export function previousTopic(history) {
  return cleanHistory(history).filter(m => m.role === 'user' && !isFollowUp(m.content)).at(-1)?.content || '';
}

export function retrievalQuestion(question, history) {
  const previous = previousTopic(history);
  return previous && isFollowUp(question) ? previous + '\nFollow-up: ' + question : question;
}
