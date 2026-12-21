// Match the word's accented spellings, including decomposed accents, without altering unrelated words.
export function plainResumeSpelling(text) {
  return String(text).replace(/r(?:é|e\u0301)sum(?:é|e\u0301|e)|resum(?:é|e\u0301)/giu, word =>
    word[0] === 'R' ? (word[1] === word[1].toUpperCase() ? 'RESUME' : 'Resume') : 'resume'
  );
}
