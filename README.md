# Dinesh Paridala · Portfolio

Personal portfolio site, built with plain HTML, CSS and JavaScript (no frameworks, no build step).

## Run locally

Open `frontend/index.html` in a browser, or serve the folder (static only, Mira uses built-in answers):

```bash
cd frontend
python -m http.server 8000
```

Then visit http://localhost:8000.

## Mira, the chat assistant

`python main.py` serves the site **and** the chat backend (standard library only, nothing to install):

1. Copy `.env.example` to `.env` and set `GROQ_API_KEY`.
2. Run `python main.py` and open http://localhost:8000.

The key stays on the server and is never sent to the browser. If the backend or key is unavailable (for example on static hosting), Mira answers from built-in Q&A in `frontend/chatbot.js`.

## Structure

```
frontend/
  index.html     page markup
  styles.css     design system, layout, animations
  script.js      loader, scroll reveals, cursor, counters, timeline, FAQ
  assets/        photo, résumé PDF, project illustrations (SVG)
```
