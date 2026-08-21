# IPU Study Hub

Ek study-material website — students University → Course → Branch → Semester choose karke notes/PDFs dekh sakte hain, aur admin panel se naya content upload kiya ja sakta hai.

**Backend:** [Firebase](https://firebase.google.com) (Firestore Database + Storage + Authentication) — Google ka free, scalable backend. Alag se server chalane ki zaroorat nahi.

## Project structure

```
ipu-study-hub/
├── index.html          → main page
├── css/
│   └── style.css       → saari styling
├── js/
│   ├── firebase-config.js  → YOUR Firebase keys yahan paste karo
│   └── app.js               → saara app logic
└── README.md
```

## 1. Firebase setup (ek baar karna hai)

1. [firebase.google.com](https://firebase.google.com) pe jao → Google se sign in → **Add project** → naam do (jaise `ipu-study-hub`) → create.
2. Left menu → **Build → Firestore Database** → **Create database** → *Start in test mode*.
3. Left menu → **Build → Storage** → **Get started** → default settings ke saath continue.
4. Left menu → **Build → Authentication** → **Get started** → **Email/Password** provider ON karo → **Users** tab me apna admin email + password add karo.
5. ⚙️ **Project settings** → neeche **Your apps** → Web icon (`</>`) se app add karo → jo `firebaseConfig` object milega, use copy karo.
6. `js/firebase-config.js` file kholo, apna config paste karo.

Jab tak config paste nahi karoge, website "Not connected" dikhayegi — crash nahi hogi.

## 2. Local me test karna

Browsers `type="module"` scripts ko seedha `file://` se open karne pe block kar sakte hain, isliye ek chhota local server chalao:

```bash
# Python already installed hota hai zyada systems pe
python3 -m http.server 8000
```

Fir browser me `http://localhost:8000` kholo.

## 3. GitHub pe push karna

```bash
cd ipu-study-hub
git init
git add .
git commit -m "Initial commit — IPU Study Hub"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

(`git remote add` wali line se pehle GitHub.com pe ek naya empty repository bana lena.)

## 4. Free hosting (public link ke liye)

**Option A — GitHub Pages (recommended, free):**
Repo Settings → Pages → Branch: `main`, folder: `/ (root)` → Save. Kuch minute me `https://<username>.github.io/<repo-name>/` pe live ho jaayega.

**Option B — Netlify Drop:**
[app.netlify.com/drop](https://app.netlify.com/drop) pe pura `ipu-study-hub` folder drag-drop karo, turant link mil jaayega.

## Security note

Firestore aur Storage abhi "test mode" me hain (khule hue). Production me jaane se pehle Firebase Console me **Firestore → Rules** aur **Storage → Rules** tab me jaake read/write rules tighten karna — taaki sirf logged-in admin hi likh sake, students sirf padh sake. Firebase docs: `firebase.google.com/docs/rules`.

## Free tier limits (Firebase Spark plan)

- Firestore: 1 GiB storage, ~50k reads/day, ~20k writes/day
- Storage: 5 GB storage, 1 GB/day download
- Authentication: free, unlimited users

Zyada traffic hone par Firebase khud usage-based **Blaze plan** offer karta hai — koi downtime nahi hota, bas beyond-free-tier usage ka billing shuru hoti hai.
