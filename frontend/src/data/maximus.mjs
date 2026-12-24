// Maximus-specific copy shared by the browser fallback and server retrieval.
const details = {
  "overview": "As a Systems Engineering Intern at Maximus, Ridha built and tested a reusable AI routing layer for the Maximus Virtual Assistant (MVA). The project used 9+ AWS services and supported handoffs among 3 specialist AI agents. She pitched the platform to senior leadership, including the VP of Enterprise Platforms, and earned an internship extension to continue development and testing.",
  "bullets": [
    "She built and tested a reusable AI routing layer for the Maximus Virtual Assistant (MVA). The project used 9+ AWS services, including Amazon Connect, Amazon Bedrock, and Amazon Q in Connect. The routing layer was designed for reuse across contact centers.",
    "She developed a multi-intent classifier with Claude on Amazon Bedrock and AWS Lambda. She refined prompts and evaluated routing across diverse caller scenarios at scale using real call transcripts.",
    "She supported handoffs among 3 specialist AI agents for Account, Repayment, and Appeals with 3-tier identity verification enforced by the backend.",
    "She collaborated on REST APIs and real-time WebSocket updates for an Amazon EC2 dashboard with 4 supervisor controls to monitor calls, join conversations, transfer callers to a queue, or return them to the assistant.",
    "She diagnosed 3 critical defects involving LLM hallucinations, JSON parsing, and session-state contamination. She verified the fixes through end-to-end regression testing.",
    "She pitched the platform to senior leadership, including the VP of Enterprise Platforms, and earned an internship extension to continue development and testing.",
    "She used GitHub Copilot and Claude Code during the internship."
  ]
};

export function experienceForAnswers(experience = []) {
  return experience.map(job => job.company === 'Maximus' ? { ...job, ...details } : job);
}
