# Shilla Memory

A private memory archive for any close-knit group: friends, family, a team, a graduating class. Every group has its own memories, inside jokes and vocabulary. This project brings them together in one place: photos, videos, stories and an internal dictionary, plus an optional AI assistant that lets you ask your archive questions in plain language.

It is private by design: sign-up is invite-only, all content sits behind login, and nothing is sent to any third party unless you enable the AI features with your own API key.

## Features

| Feature | Description |
|---|---|
| People | A profile for every member, with their own posts |
| Albums and photos | Upload photos and videos, organize them in albums, tag people, comment and star |
| Memories | Written stories tied to a time period and photos |
| Dictionary | The group's own words, their meanings and origin stories |
| Court | Playful "cases" that members vote on |
| Stats | Numbers about the group's activity |
| Books | Monthly books built from memories and photos, with a reader |
| Secret notes | A private inbox readable only by the admin |
| Intro show | A countdown and animated intro with music and a personal letter for each member |
| Two languages | Arabic and English, with proper text direction |
| AI (optional) | Archive chatbot and photo analyzer (see the AI section) |

## Tech stack

- **Backend:** Django 6, Django REST Framework, PostgreSQL, token authentication.
- **Frontend:** React, Vite, React Router.
- **AI:** CrewAI with OpenAI models (optional).
- **Configuration:** environment variables via `python-decouple`.

## Quick start

**1. Backend**

```bash
python -m venv .venv
source .venv/bin/activate        # on Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # fill in the values inside .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

**3. Local production build**

```bash
npm run build
npm run preview
```
## Customizing the intro

The intro show is optional and works out of the box without any media files. To personalize it, add your own files (they are git-ignored, so they stay private):

- `frontend/public/group.jpg`: your group photo for the shattering-photo scene (a gradient is used if missing).
- `frontend/public/intro/weather.mp3`, `certs.mp3`, `sad.mp3`, `warm.mp3`: the soundtrack of each scene (the intro is silent if missing). Use music you have the rights to.
- Names, jokes and numbers live in `frontend/src/pages/intro/ComedySegment.jsx`, `SadSegment.jsx`, `FreezeSegment.jsx` and `frontend/src/pages/CountdownPage.jsx`.
- Add `?intro=1` to the URL to replay the intro, or `?countdown` to replay the countdown.

## AI

The project ships with AI features that are **off by default**: no keys are bundled and the site works fully without them. Anyone who wants them adds their own key. Built on **CrewAI** with **OpenAI** models.

### Status

| Feature | Status |
|---|---|
| Archive chatbot (`/ask`) | Ready, works once a key is added |
| Photo analyzer | Ready as a module, not yet wired to photo upload |
| Automatic caption filling | Planned |
| Semantic search, AI-written monthly books, chat import | Ideas for development |

### Archive chatbot

The `/ask` page lets you question the archive in natural language, for example "What happened on the summer trip?". Each answer comes with its **sources**: links to the photos, memories and dictionary words it relied on.

**How it works:**
1. It searches the question's keywords across captions, album titles, memories and the dictionary.
2. It sends only those matches (not the whole archive) to the model.
3. The model is told to answer from these entries only, and to say "I don't know" when the answer is not there.
4. Sources are filtered on the server, so the model cannot invent links.

**Privacy:** it does not identify people from their faces, does not guess personal details, and does not invent events, dates or places. Every endpoint requires login.

### Enabling it

1. Add your key to `.env` (never committed to git):
   ```
   OPENAI_APIKEY=your-key
   OPENAI_MODEL=gpt-4o-mini
   ```
2. Restart the server.

Without a key, the UI shows a "feature not enabled" message and nothing breaks.

### Photo analyzer

For each photo it returns a structured JSON result: `description`, `suggested_caption`, `tags`, `mood`, `time_of_day` and `is_dark_or_blurry`. Agents and tasks are defined in YAML files, so they can be tuned without touching code.

### Ideas for development

- Wire the analyzer into photo upload to fill captions automatically (which also strengthens the chatbot, since its search relies on captions).
- Semantic search (embeddings) instead of keyword matching.
- AI-written summaries for the monthly books.
- Import the group's chat history to build the dictionary and memories.
- Any new agent: create a folder under `core/crews/` with the same structure as `archive_chat`.


## Management commands

| Command | Purpose |
|---|---|
| `python manage.py build_month_books` | Build monthly books from archive content |
| `python manage.py make_image_thumbnails` | Generate thumbnails for existing images to speed up browsing |
| `python manage.py optimize_videos` | Optimize videos for faster loading |

## Project structure

```
├── config/                 # Django settings and URL routes
├── core/
│   ├── models/             # Albums, photos, memories, dictionary, people ...
│   ├── views/              # API endpoints
│   ├── crews/              # AI modules
│   │   ├── photo_analysis/
│   │   └── archive_chat/
│   ├── tools/              # LLM configuration
│   └── management/commands/
├── frontend/               # React + Vite
│   └── src/
│       ├── pages/          # Pages (pages/intro holds the intro show)
│       ├── components/
│       └── i18n/           # Translations
├── .env.example
└── manage.py
```

## Security

- **Secrets** are read from environment variables (`.env`) and never committed.
- **Private files** (`media/`, backups, personal photos and music) are excluded in `.gitignore`.
- **All API endpoints** require login by default, and registration needs an invite code (`INVITE_CODE`).
- **Admin pages** (such as secret notes) are staff-only.
- **AI** is off without a key, and only sends the relevant archive excerpts.
- **Before deploying publicly:** set `DEBUG=False`, restrict `ALLOWED_HOSTS`, and do not make the repository public until its history is free of private files.

