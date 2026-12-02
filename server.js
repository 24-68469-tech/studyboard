require("dotenv").config();
const path = require("path");
const express = require("express");
const admin = require("firebase-admin");

const app = express();
const PORT = process.env.PORT || 3000; // Render injects PORT

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let items; // Firestore collection, set once Firebase initializes

// ---------- Firebase setup ----------
function initFirebase() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    console.error("FIREBASE_SERVICE_ACCOUNT is not set. Add it to .env (local) or Render environment variables.");
    return;
  }
  try {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
    items = admin.firestore().collection("items");
    console.log("Connected to Firebase (Firestore + Auth)");
  } catch (err) {
    console.error("Firebase initialization failed:", err.message);
  }
}

// ---------- Middleware ----------
function requireDb(req, res, next) {
  if (!items) return res.status(503).json({ error: "Database not connected" });
  next();
}

// Verifies the Google/Firebase ID token sent as "Authorization: Bearer <token>"
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Sign in required" });
  try {
    req.user = await admin.auth().verifyIdToken(token);
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired sign-in" });
  }
}

function validateItem(body) {
  const errors = [];
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  if (!title) errors.push("title is required");
  else if (title.length > 100) errors.push("title must be 100 characters or fewer");
  if (note.length > 500) errors.push("note must be 500 characters or fewer");
  return { errors, value: { title, note } };
}

function serialize(doc) {
  const data = doc.data();
  return { id: doc.id, ...data, createdAt: data.createdAt.toDate() };
}

// ---------- API routes ----------

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", database: items ? "connected" : "disconnected" });
});

// GET /api/items -> 200 OK, public, newest first
app.get("/api/items", requireDb, async (req, res) => {
  try {
    const snap = await items.orderBy("createdAt", "desc").get();
    res.status(200).json(snap.docs.map(serialize));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not read items" });
  }
});

// POST /api/items -> 201 Created | 400 validation | 401 not signed in
app.post("/api/items", requireDb, requireAuth, async (req, res) => {
  const { errors, value } = validateItem(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  try {
    const doc = {
      ...value,
      author: req.user.name || req.user.email,
      authorEmail: req.user.email,
      uid: req.user.uid,
      createdAt: new Date(),
    };
    const ref = await items.add(doc);
    res.status(201).json({ id: ref.id, ...doc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not save item" });
  }
});

// GET /api/items/:id -> 200 OK | 404 not found
app.get("/api/items/:id", requireDb, async (req, res) => {
  try {
    const doc = await items.doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Item not found" });
    res.status(200).json(serialize(doc));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not read item" });
  }
});

app.use("/api", (req, res) => res.status(404).json({ error: "Route not found" }));

initFirebase();
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
