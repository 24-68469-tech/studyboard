# Study Board: Cloud PaaS Web App and REST API

IT 412 Platform Technologies, Final Project.
Stack: Node.js + Express, Firebase (Firestore database + Google sign-in), Render (PaaS).

**Live URL:** https://YOUR-APP-NAME.onrender.com  *(replace after deploying)*
**GitHub repo:** https://github.com/YOUR-USERNAME/YOUR-REPO  *(replace)*
**Group members:** Balba, Aeron Joseph F.; Balahadia, Ryan F.; Olivar, Cedric James M.; Ramos, Jhon Daryl O.; Reynancia, Julius S.; Garcia, Christine Mae S.

## How it works
- **Real-time:** the page listens to Firestore, so a new post appears instantly in every open browser with no refresh. If live reads are blocked by the rules, it falls back to `GET /api/items`.
- Anyone can read the board. To post, a user clicks **Sign in with Google** (any Gmail account).
- The browser gets a Firebase ID token and sends it as `Authorization: Bearer <token>`.
- The Express server verifies the token with the Firebase Admin SDK, then saves the post in Firestore. The author name comes from the verified Google account, not from the form.

## API

| Method | Route | Auth | Success | Errors |
|---|---|---|---|---|
| GET | `/api/items` | none | 200 | 500, 503 |
| POST | `/api/items` | Bearer token | 201 | 400 validation, 401 not signed in, 500, 503 |
| GET | `/api/items/:id` | none | 200 | 404 not found |
| GET | `/api/health` | none | 200 | |

POST body: `{ "title": "Midterm review", "note": "Chapters 3 to 5" }`

## Firebase setup (once)
1. https://console.firebase.google.com > **Add project** (Analytics not needed).
2. **Build > Authentication > Get started > Sign-in method > Google > Enable** (pick a support email).
3. **Build > Firestore Database > Create database** (production mode, any region). Under **Rules**, publish:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /items/{id} { allow read: if true; allow write: if false; }
     }
   }
   ```
   Everyone can read posts (this powers the real-time board). Nobody can write from the browser: all writes go through our server, which checks the Google sign-in and uses the Admin SDK (the Admin SDK bypasses these rules).
4. **Project settings (gear) > General > Your apps > Add app > Web (`</>`)**. Copy the config into `public/firebase-config.js`.
5. **Project settings > Service accounts > Generate new private key**. This downloads a JSON file. It is a secret: never commit it.
6. After deploying: **Authentication > Settings > Authorized domains > Add domain** `YOUR-APP-NAME.onrender.com` (localhost is already allowed).

## Run locally
```bash
npm install
cp .env.example .env     # paste the whole service-account JSON on one line after FIREBASE_SERVICE_ACCOUNT=
npm start                # open http://localhost:3000  (not the .html file directly)
```

## Deploy on Render
1. Push this folder to a public GitHub repo (`.env` is git-ignored).
2. Render > New > Web Service > connect the repo.
   - Build command: `npm install`  |  Start command: `npm start`  |  Instance type: Free
   - Environment variable: `FIREBASE_SERVICE_ACCOUNT` = the full contents of the service-account JSON file
3. Add the `.onrender.com` domain to Firebase Authorized domains (step 6 above).
4. The free tier sleeps when idle, so the first load can take about 50 seconds.

## Postman test checklist (screenshot each)
Replace `{{url}}` with your live URL. To get a token for the signed-in tests: open your site with `?debug=1` at the end of the URL, sign in with Google, click **Copy ID token**, and paste it into Postman under **Authorization > Bearer Token** (tokens expire after about 1 hour).

| # | Request | Expected |
|---|---|---|
| 1 | `POST {{url}}/api/items` with Bearer token, body `{"title":"Test","note":"hello"}` | 201 Created |
| 2 | `GET {{url}}/api/items` | 200 OK, includes the record from test 1 |
| 3 | `POST {{url}}/api/items` with Bearer token, body `{"title":""}` | 400 Bad Request |
| 4 | `POST {{url}}/api/items` with **no** token | 401 Unauthorized |
| 5 | `GET {{url}}/api/items/<id from test 1>` | 200 OK |
| 6 | `GET {{url}}/api/items/doesnotexist` | 404 Not Found |
