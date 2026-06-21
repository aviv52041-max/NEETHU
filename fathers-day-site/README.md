# Father's Day Tribute — Anumod Kumar V

A personal Father's Day website made by **Neethumol**, with a frontend (HTML/CSS/JS)
and a real backend (Node.js) that saves "Why We Love Him" messages permanently to a
file on the server, so they don't disappear when the page is refreshed or reopened later.

## What's inside

```
fathers-day-site/
├── server.js          ← backend (pure Node.js, no install needed)
├── package.json
├── data/
│   └── reasons.json   ← where submitted messages are stored
└── public/            ← frontend
    ├── index.html
    ├── style.css
    ├── script.js
    └── images/
        └── father.png ← your dad's photo
```

## How to run it

You need [Node.js](https://nodejs.org) installed (any modern version, 16+).

1. Open a terminal in this folder (`fathers-day-site`).
2. Start the server:
   ```
   node server.js
   ```
3. Open your browser to:
   ```
   http://localhost:3000
   ```

That's it — no `npm install` needed, since the backend only uses Node's built-in
modules. The page will load, and the "Why We Love Him" wall will start empty until
people add their own reasons.

## How the backend works

- `GET /api/reasons` — returns all saved messages as JSON.
- `POST /api/reasons` — saves a new `{ author, reason }` message to `data/reasons.json`.
- `DELETE /api/reasons/:id` — removes a single message (not wired to any button in the
  UI on purpose, but you can call it directly if you ever need to clean up a message).

Every message is written to `data/reasons.json` on the server's disk, so it survives
server restarts and page refreshes — it's a real, persistent backend, not just
browser storage.

## Hosting it for real (optional)

If you want family members anywhere to see and add to the wall (not just on your own
computer), you'll need to deploy it to a host that runs Node.js, for example:
- [Render](https://render.com) (has a free tier)
- [Railway](https://railway.app)
- Any VPS with Node installed

Upload this whole folder, set the start command to `node server.js`, and the site
will be live at whatever URL the host gives you.

## Customizing

- **Photo**: replace `public/images/father.png` with any other photo (keep the same filename, or update the `<img src="...">` in `index.html`).
- **Letter text**: edit the paragraph inside `<section class="letter">` in `index.html`.
- **Colors**: all colors are defined as CSS variables at the top of `style.css` under `:root`.
