# Ridha-GPT

A conversational portfolio for recruiters and hiring managers to explore Ridha Mahmood's experience, skills, projects, and contact information.

Live demo: [ridha-gpts.netlify.app](https://ridha-gpts.netlify.app/)

## Features

- Responsive React chat interface, suggested recruiter questions, and direct professional links.
- OpenAI-powered answers using GPT-6 Luna and retrieval from the public profile. Recent chat turns are included for contextual follow-up questions.
- Automatic conversational profile-based fallback when API credits run out, a key is missing, or the AI/network is unavailable. Fallback answers are labeled and never use a paid AI service.
- A temporary cooldown after upstream errors avoids repeated unsuccessful requests.
- Netlify edge rate limiting protects the single paid AI endpoint: 10 requests per IP and domain within 180 seconds. Legacy API routes redirect to this endpoint, and visitors who receive HTTP 429 can still get free local profile answers. This is abuse protection, not a global spending cap; enforcement can lag briefly and distributed traffic can still incur costs.
- Server-side API credentials; public-facing errors never include upstream billing details.

## Architecture

- Frontend: React, Vite, Tailwind CSS.
- Backend: Netlify Functions, OpenAI embeddings and chat completions when available.
- Rate limiting: `netlify/functions/portfolio-answer.mjs` defines the protected `/api/ask` path. Check Netlify deploy logs for rule validation after deployment.
- Profile: `frontend/src/data/resume.json` is the shared source of profile information. Keep it current.
- Fallback: `frontend/src/lib/profileAnswers.mjs` provides deterministic profile answers on both server and client.

## Development

```sh
npm install
npm install --prefix frontend
npm run dev --prefix frontend
npm run build --prefix frontend
node --test tests/assistant.test.mjs
```

Frontend development without Netlify uses the local fallback if the API is unreachable. For AI answers on Netlify, configure `OPENAI_API_KEY` in the site's server-side environment variables and maintain API billing credits. Never include the key in client-side code. Without credits, résumé-based questions remain available but unrestricted general AI answers are not.

## Contact

- Email: [rmah6390@gmail.com](mailto:rmah6390@gmail.com)
- LinkedIn: [Ridha Mahmood](https://www.linkedin.com/in/ridha-mahmood)
