import { experienceForAnswers } from '../data/maximus.mjs';
import { cleanHistory, isFollowUp, previousTopic } from './conversation.mjs';
// Natural, short responses grounded exclusively in the public professional profile.
// This deterministic fallback is used only when the OpenAI service is unavailable.
const normalize = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim();
const includes = (q, phrase) => (' ' + q + ' ').includes(' ' + normalize(phrase) + ' ');
const join = (...parts) => parts.flat().filter(Boolean).join(' ');
const stop = new Set('a an and are as at about been build built by can could did do does for from had has have he her hers him how i in is it its me most of on or ridha ridhas she that the their them they this to use used using was were what when where which who why will with would you your worked work experience role job tell describe explain know details more specific'.split(' '));
const terms = s => [...new Set(normalize(s).split(/\s+/).filter(w => w && !stop.has(w)))];
const score = (text, query) => terms(query).reduce((sum, word) => sum + (includes(normalize(text), word) ? (word.length > 4 ? 2 : 1) : 0), 0);
const ranked = (facts, query) => facts.map(text => ({ text, score: score(text, query) })).filter(x => x.score > 0).sort((a,b) => b.score-a.score);
const list = (xs) => xs.length < 2 ? xs.join('') : xs.length === 2 ? xs.join(' and ') : xs.slice(0,-1).join(', ') + ', and ' + xs.at(-1);
const sentenceCount = (s) => (s.match(/[.!?](?=\s|$)/g) || []).length;
const compact = (...parts) => {
  const out = [];
  let count = 0;
  for (const part of parts.flat().filter(Boolean)) {
    const n = Math.max(1, sentenceCount(part));
    if (out.length && count + n > 4) break;
    out.push(part); count += n;
  }
  return out.join(' ');
};
const projectLink = p => p.live ?? p.demo ?? p.repo;
const projectReply = (p, question, wantsLinks) => {
  if (!p) return 'I can’t confirm that project.';
  const focused = ranked(p.details || [], question);
  return compact(p.desc, focused[0]?.text || p.details?.[0]) + (wantsLinks && projectLink(p) ? ' You can explore the project at ' + projectLink(p) + '.' : '');
};
const unknown = 'I can’t confirm that detail about Ridha. Feel free to ask about her work, technical skills, projects, or education.';

export function profileAnswer(question, profile, history = []) {
  const q = normalize(question);
  const has = (...phrases) => phrases.some(phrase => includes(q, phrase));
  const skills = profile.technical_skills || {};
  const jobs = experienceForAnswers(profile.experience);
  const projects = profile.projects || [];
  const current = jobs.find(j => j.end === 'Present');
  const edu = profile.education?.[0];
  const wantsLinks = has('link', 'links', 'live', 'deployed', 'demo', 'repository', 'repo', 'github', 'devpost', 'where can i see');
  const wantsTime = has('when', 'dates', 'date', 'how long', 'duration', 'start', 'end');
  const wantsPlace = has('where', 'location', 'remote', 'hybrid', 'onsite');
  if (has('resume', 'cv', 'curriculum vitae') && (has('download', 'pdf', 'link', 'file', 'copy', 'see', 'view', 'where', 'get', 'send', 'share') || /^(?:(?:ridhas|her|the|latest|updated) )?(?:resume|cv)$/.test(q) || has('show me', 'can i have'))) {
    return 'You can view or download Ridha’s latest resume here: ' + profile.links.resume;
  }
  if (has('portfolio website', 'personal website', 'portfolio link', 'ridhamahmood com') && !has('project', 'projects', 'built', 'how does')) return 'You can explore Ridha’s engineering portfolio at ' + profile.links.portfolio + '.';
  if (has('salary', 'compensation', 'age', 'address', 'phone', 'gpa', 'visa', 'sponsorship', 'references', 'married', 'religion', 'politics')) return unknown;
  const maximus = jobs.find(j => j.company === 'Maximus');
  if (maximus && !has('entire', 'whole') && !jobs.some(j => j !== maximus && includes(q, j.company.toLowerCase()))) {
    if (has('vp of enterprise platforms', 'internship extension', 'extended internship') ||
        (has('maximus', 'mva', 'internship') && has('leadership', 'pitch', 'pitched', 'extension', 'extended', 'presented'))) {
      return 'Ridha pitched the Maximus Virtual Assistant platform to senior leadership, including the VP of Enterprise Platforms. She earned an internship extension to continue development and testing of the AI routing layer.';
    }
    if (has('aws services', 'aws tools') && has('how many', 'maximus', 'mva', 'internship')) {
      return 'The Maximus project used 9+ AWS services, including Amazon Connect, Amazon Bedrock, Amazon Q in Connect, AWS Lambda, and Amazon EC2. Ridha built and tested the AI routing layer for 3 specialist agents.';
    }
  }
  if (has('entire mva', 'whole mva', 'entire virtual assistant', 'whole virtual assistant', 'entire platform', 'whole platform') && has('mva', 'maximus', 'virtual assistant')) {
    return 'Ridha did not develop the entire Maximus Virtual Assistant (MVA). She designed, developed, and tested its reusable, contact center-agnostic AI routing layer, using Amazon Connect, Amazon Bedrock, and Amazon Q in Connect. It supported three specialist AI agents, cross-agent handoffs, and backend-enforced three-tier identity verification.';
  }
  if (has('recruiter', 'hiring manager', 'why hire', 'good candidate', 'stand out', 'makes her qualified', 'why should', 'what makes ridha', 'worth hiring')) {
    return 'As a recruiter, the key thing to know about Ridha is that she has hands-on experience building and testing AI-powered systems, not just coursework. At Maximus, she developed and tested a reusable AI routing layer for MVA, investigated three critical software defects, and helped integrate real-time dashboard controls. Her current teaching assistant role also shows that she can communicate complex technical concepts clearly.';
  }
  const credentials = has('certification', 'certifications', 'certified', 'certs', 'certificate', 'certificates', 'credential', 'credentials', 'microcredential', 'microcredentials', 'badge', 'badges');
  const serverless = skills.certifications?.find(c => c.startsWith('AWS Serverless Demonstrated'));
  const priorBadge = /serverless demonstrated|aws (?:badge|cert|microcredential)|credly/i.test(cleanHistory(history).at(-1)?.content || '');
  if (serverless && (has('aws serverless demonstrated', 'serverless demonstrated', 'credly', 'serverless lab', 'serverless assessment') ||
      (has('aws', 'amazon web services', 'serverless') && (credentials || has('verify', 'verification', 'cert'))) ||
      (priorBadge && (has('expire', 'expires', 'expiration', 'issued', 'verify', 'verification', 'link', 'valid until', 'lab', 'assessment', 'which services', 'what services') || isFollowUp(question))))) {
    const wantsDetails = has('lab', 'assessment', 'services', 'test', 'cover', 'skills', 'involve') || isFollowUp(question);
    return join('Ridha earned ' + serverless + '.', wantsDetails && profile.serverless_assessment, 'Verify the badge on Credly: ' + profile.links.aws_serverless);
  }
  if (isFollowUp(question)) {
    const prior = normalize(previousTopic(history));
    const job = jobs.find(j => (j.aliases || []).some(a => includes(prior, a)));
    const project = projects.find(p => (p.aliases || []).some(a => includes(prior, a)));
    const previousAnswer = cleanHistory(history).filter(m => m.role === 'assistant').at(-1)?.content || '';
    const more = (facts) => facts.filter(f => !normalize(previousAnswer).includes(normalize(f))).slice(0,2);
    if (job && job.bullets?.length) {
      const details = more(job.bullets);
      if (details.length) return compact('At ' + job.company + ', ' + details[0].replace(/^She /, 'Ridha '), details[1]);
      return job.overview;
    }
    if (project && project.details?.length) {
      const details = more(project.details);
      if (details.length) return compact('For ' + project.name.split('|')[0].trim() + ', ' + details[0].replace(/^She /, 'Ridha '), details[1]);
      return project.desc;
    }
    if (['project', 'projects', 'portfolio'].some(t => includes(prior,t))) {
      return 'Beyond building Ridha-GPT, Ridha implemented embeddings and cosine similarity to ground the assistant’s answers in her profile. For Safefier, she wrote backend safety checks and test cases and helped deliver a working prototype during the 60-hour PatriotHacks hackathon.';
    }
    if (['skill','skills','technical','stack'].some(t => includes(prior,t))) {
      return 'Ridha has applied her technical skills in practical settings. She built an intent-classification pipeline using Claude, Amazon Bedrock and AWS Lambda, and used REST APIs and WebSockets to support a live operations dashboard at Maximus. She also has experience with software testing and troubleshooting.';
    }
    return 'Beyond her computer science studies, Ridha has practical experience taking AI and software systems from development through testing. At Maximus, she developed and tested a reusable AI routing layer for MVA that supported three specialist AI agents and root-caused three critical software defects. She also supports four sections of a senior-level computing ethics and law course at GMU.';
  }
  if (has('clearance', 'citizenship', 'citizen', 'work authorization', 'eligible for clearance', 'security clearance')) {
    return [profile.eligibility?.citizenship, profile.eligibility?.clearance, profile.eligibility?.active_clearance && 'Active clearance: ' + profile.eligibility.active_clearance].filter(Boolean).join('. ') + '.';
  }
  if (has('contact', 'email', 'linkedin', 'reach out', 'get in touch', 'connect with')) {
    return 'You can contact Ridha at ' + profile.contact.email + ' or connect with her on LinkedIn at ' + profile.links.linkedin_full + '.';
  }
  if (has('github') && !has('project', 'projects', 'repo', 'repository', 'copilot', 'used', 'use', 'did', 'how')) return 'You can explore Ridha’s public repositories on GitHub: ' + profile.links.github;
  if (has('graduation', 'graduate', 'graduating', 'expected graduation', 'degree', 'major', 'minor', 'coursework', 'courses', 'school', 'university', 'college', 'education') && !has('teaching', 'assistant', 'ta', 'uta', 'cs 405', 'cs405', 'work', 'role', 'job', 'internship')) {
    const base = 'Ridha is pursuing a Bachelor of Science in Computer Science at George Mason University and expects to graduate in Spring 2027.';
    return has('coursework', 'courses', 'classes', 'subjects') ? join(base, 'Her relevant coursework includes ' + list(edu.coursework) + '.') : base;
  }
  if (credentials) {
    return 'Ridha’s credentials include ' + list(skills.certifications || []) + '.';
  }
  if (has('honors', 'awards', 'deans list', 'scholarship', 'scholar', 'cci scholar') && !has('syncdata', 'internship')) {
    return 'Ridha’s honors include ' + list(skills.honors_programs || []) + '.';
  }
  if (has('target', 'targeting', 'seeking', 'looking for', 'career goals', 'job opportunities', 'interested in', 'roles is')) {
    return 'Ridha is interested in new-graduate software engineering, systems engineering, forward deployed engineering, and AI engineering opportunities.';
  }
  // Named roles and projects take precedence over generic categories.
  const namedJob = jobs.find(j => (j.aliases || []).some(a => includes(q,a)));
  const namedProject = projects.find(p => (p.aliases || []).some(a => includes(q,a)));
  if (namedJob && !namedProject) {
    if (wantsTime && !has('what did', 'how did', 'what has')) return namedJob.end === 'Present' ? 'Ridha has worked as an undergraduate teaching assistant at George Mason University since ' + namedJob.start + '.' : 'Ridha worked as ' + namedJob.role + ' at ' + namedJob.company + ' from ' + namedJob.start + ' to ' + namedJob.end + '.';
    if (wantsPlace && !has('how', 'what')) return 'Her ' + namedJob.role.split('|')[0].trim() + ' role at ' + namedJob.company + ' is listed in ' + namedJob.location + '.';
    // Ignore employer-only matches and return a concise overview unless a real detail is requested.
    const topicWords = terms(q).filter(w => !(namedJob.aliases || []).some(a => includes(normalize(a),w)));
    const relevant = ranked(namedJob.bullets || [], topicWords.join(' '));
    if (relevant.length && relevant[0].score > 0) return compact('At ' + namedJob.company + ', ' + relevant[0].text.replace(/^She /, 'Ridha '), relevant[1]?.score >= 3 ? relevant[1].text : '');
    return namedJob.overview;
  }
  if (namedProject) return projectReply(namedProject, q, wantsLinks || has('project', 'built', 'what is', 'how does'));
  if (has('project', 'projects', 'portfolio', 'deployed', 'repositories', 'side projects', 'demo', 'hackathon') || (has('built') && !has('with', 'using', 'at'))) {
    if (has('deployed', 'live') && !has('projects')) return 'Ridha-GPT is deployed on Netlify and uses React, Netlify Functions, and OpenAI to answer questions about Ridha. You can visit it at ' + projects[0].live + '.';
    return compact(projects.map((p,i) => i === 0 ? p.desc : p.desc.replace(/^Ridha built /, 'She also built '))) + ' You can explore Ridha-GPT at ' + projectLink(projects[0]) + ' and Safefier at ' + projectLink(projects[1]) + '.';
  }
  if (has('most recent internship', 'most recent completed internship', 'latest internship', 'last internship', 'last role', 'recent internship', 'recent role', 'previous internship') && !has('project', 'projects')) {
    return compact('Ridha’s most recent completed internship was on the CX AI Innovation team from May to October 2026.', maximus?.overview);
  }
  if (has('current role', 'currently', 'current job', 'right now', 'present role')) return current.overview;
  if (has('summary', 'summarize', 'brief', 'introduce', 'overview', 'background', 'who is ridha', 'about ridha', 'tell me about yourself', 'tell me about ridha')) return profile.summary;
  if (has('why hire', 'good candidate', 'stand out', 'makes her qualified', 'why should', 'strengths', 'what makes ridha')) {
    return 'Ridha combines software and systems engineering experience with practical knowledge of generative AI, AWS, and software testing. At Maximus, she developed and tested a reusable AI routing layer for MVA and helped root-cause three critical software defects. Her teaching assistant role also demonstrates experience communicating technical concepts and guiding students.';
  }
  if (has('skills', 'skill', 'technical', 'stack', 'languages', 'technologies', 'tools', 'programming')) {
    if (has('security', 'networking', 'cybersecurity')) return 'Ridha has knowledge of TCP/IP, UDP, routing protocols, Wireshark, OpenSSL, and Kali Linux. Her SyncData.ai internship also involved compliance automation aligned with NIST, ISO 27001, and SOC 2.';
    if (has('testing', 'qa', 'debugging')) return 'Ridha has experience with end-to-end and regression testing, test case development, quality assurance, root cause analysis, and technical troubleshooting. At Maximus, she identified and helped validate fixes for three critical software defects.';
    if (has('cloud', 'aws', 'systems')) return 'Ridha has hands-on AWS experience with Amazon Connect, Amazon Bedrock, Amazon Q in Connect, Lambda, and EC2. She has also worked with REST APIs, WebSockets, cloud infrastructure, systems integration, and serverless architecture.';
    if (has('ai', 'ml', 'machine learning', 'generative ai')) return 'Ridha’s AI experience includes LLMs, prompt engineering, RAG, embeddings, intent classification, multi-agent orchestration, LLM evaluation, and hallucination detection. She applied these skills at Maximus and in her Ridha-GPT and Safefier projects.';
    if (has('languages', 'coding', 'programming')) return 'Ridha’s programming skills include Python, Java, SQL, TypeScript, JavaScript, C, HTML, and CSS. She also works with React, Node.js, and object-oriented programming (OOP).';
    return 'Ridha’s strongest technical areas are software engineering, AWS cloud systems, generative AI, and software testing. She works with Python, Java, JavaScript/TypeScript, SQL, React, and Node.js, and has practical experience with Amazon Connect, Bedrock, Lambda, REST APIs, and WebSockets.';
  }
  if (has('experience', 'most recent experience', 'work history', 'intern', 'internship', 'internships', 'employment', 'worked', 'work experience', 'professional experience', 'work at', 'roles', 'companies', 'jobs') && !has('with', 'using', 'in aws', 'in ai', 'in python', 'in java', 'in testing', 'in cybersecurity')) {
    return 'Ridha recently worked as a Systems Engineering Intern at Maximus, building and testing an AI routing layer for 3 specialist agents on a project using 9+ AWS services. She presented the platform to the VP of Enterprise Platforms and earned an internship extension. She currently serves as an undergraduate teaching assistant at George Mason University. Her previous experience includes software and AI development at SyncData.ai and process automation at DLT Solutions.';
  }
  // A specific tool or technique can be answered with the most relevant recorded accomplishment.
  const facts = [...jobs.flatMap(j => (j.bullets || []).map(text => ({text, label:j.company, kind:'job'}))), ...projects.flatMap(p => (p.details || []).map(text => ({text, label:p.name.split('|')[0].trim(), kind:'project'})))];
  const rankedFacts = facts.map(f => ({...f, score:score(f.text,q)})).filter(f => f.score >= 2).sort((a,b) => b.score-a.score);
  const allSkills = Object.entries(skills).filter(([key]) => !['certifications','honors_programs'].includes(key)).flatMap(([,items])=>items);
  const matches = allSkills.filter(s => normalize(s).length > 1 && includes(q,s));
  if (matches.length || rankedFacts.some(f => f.score >= 4)) {
    const intro = matches.length ? 'Ridha has experience with ' + list(matches) + '.' : 'Ridha has relevant hands-on experience in this area.';
    const matched = rankedFacts[0];
    return matched ? compact(intro, (matched.kind === 'job' ? 'At ' : 'For ') + matched.label + ', ' + matched.text.replace(/^She /,'she ')) : intro;
  }
  if (has('hello', 'hi', 'hey')) return 'Hi! I’m Ridha’s portfolio assistant. Ask me about her software engineering experience, technical skills, projects, or education.';
  return unknown;
}
