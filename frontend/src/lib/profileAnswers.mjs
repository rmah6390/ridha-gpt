// Deterministic answers from the public profile, without an API or invented facts.
const normalize = (s) => String(s ?? '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim();
const includes = (q, phrase) => (' ' + q + ' ').includes(' ' + normalize(phrase) + ' ');
const lines = (...parts) => parts.flat().filter(Boolean).join('\n');
const jobText = (job) => lines(
  job.role + ' — ' + job.company + ' (' + [job.start, job.end].filter(Boolean).join(' – ') + ')',
  (job.bullets || []).map(b => '• ' + b)
);
const projectText = (p) => p ? lines(p.name, p.desc, (p.details || []).map(x => '• ' + x),
  p.repo && 'Repository: ' + p.repo, p.live && 'Live site: ' + p.live) : 'This project is not documented in the profile.';

export function profileAnswer(question, profile) {
  const q = normalize(question);
  const skills = profile.technical_skills || {};
  const jobs = profile.experience || [];
  const projects = profile.projects || [];
  const contact = lines('Email: ' + profile.contact.email, 'LinkedIn: ' + profile.links.linkedin_full);
  const has = (...terms) => terms.some(term => includes(q, term));
  const unknown = 'I can’t confirm that from Ridha’s published profile. You can ask about her experience, projects, technical skills, education, or contact information.';
  if (has('salary', 'citizenship', 'clearance', 'age', 'address', 'phone', 'gpa', 'visa', 'sponsorship', 'references')) return unknown;
  if (has('contact', 'email', 'linkedin', 'reach out', 'get in touch')) return contact;
  if (has('github') && !has('project', 'projects', 'bot')) return 'GitHub: ' + profile.links.github;
  if (has('ridha-gpt', 'ridha gpt', 'personal assistant')) return projectText(projects[0]);
  if (has('discord', 'discord bot')) return projectText(projects.find(p => /discord/i.test(p.name)));
  if (has('accessibility', 'low vision')) return projectText(projects.find(p => /accessibility/i.test(p.name)));
  for (const job of jobs) {
    const aliases = [job.company, job.company.split(' (')[0], ...job.company.split(/\s+/).filter(w => w.length > 3)];
    if (aliases.some(a => includes(q, a))) return jobText(job);
  }
  if (has('certification', 'certifications', 'certified', 'certificate', 'scholar', 'honors', 'awards')) {
    return lines('Certifications and programs:', [...(skills.certifications || []), ...(skills.honors_programs || [])].map(s => '• ' + s));
  }
  if (has('education', 'degree', 'university', 'college', 'graduation', 'graduate', 'graduating', 'major', 'minor', 'gmu')) {
    return profile.education.map(e => lines(e.degree, e.school, e.expected_graduation && 'Expected graduation listed in profile: ' + e.expected_graduation)).join('\n\n');
  }
  if (has('target', 'targeting', 'seeking', 'looking for', 'roles', 'career goals', 'job opportunities')) {
    return lines('Ridha’s listed target roles:', profile.target_roles.map(r => '• ' + r));
  }
  if (has('project', 'projects', 'portfolio', 'deployed', 'built', 'repository', 'repositories', 'demo')) {
    const selected = has('deployed', 'live') ? projects.filter(p => p.live) : projects;
    return selected.map(projectText).join('\n\n');
  }
  if (has('experience', 'work history', 'internship', 'internships', 'employment', 'worked', 'impact', 'accomplishments', 'last role', 'current role', 'recent role', 'automation', 'leadership')) {
    if (has('last role', 'recent role', 'current role')) return lines('Roles listed in Ridha’s profile:', jobs.map(jobText)).replace(/\n(?=[^•\n]+ — )/g, '\n\n');
    return jobs.map(jobText).join('\n\n');
  }
  if (has('skills', 'skill', 'technical', 'stack', 'languages', 'technologies', 'tools', 'programming', 'strengths')) {
    return lines('Programming: ' + (skills.programming_languages || []).join(', '),
      'Tools and platforms: ' + (skills.tools_platforms || []).join(', '),
      'AI: ' + (skills.ai_ml || []).join(', '));
  }
  const allSkills = [...(skills.programming_languages || []), ...(skills.tools_platforms || []), ...(skills.ai_ml || [])];
  const matches = allSkills.filter(s => includes(q, s) && normalize(s).length > 1);
  if (matches.length) {
    const relevant = [...jobs.flatMap(j => (j.bullets || []).filter(b => matches.some(s => includes(normalize(b), s))).map(b => j.company + ': ' + b)),
      ...projects.filter(p => matches.some(s => includes(normalize(JSON.stringify(p)), s))).map(p => p.name + ' — ' + (p.desc || p.details?.[0] || ''))];
    return lines('Ridha lists ' + matches.join(', ') + ' among her skills.', relevant.slice(0, 4));
  }
  if (has('summary', 'summarize', 'introduce', 'overview', 'background', 'who is ridha', 'about ridha', 'tell me about yourself', 'tell me about ridha', 'why hire', 'hello', 'hi')) {
    return lines(profile.summary, 'Her profile includes experience at ' + jobs.map(j => j.company).join(', ') + '.', 'Featured projects: ' + projects.map(p => p.name).join(', ') + '.');
  }
  return unknown;
}
