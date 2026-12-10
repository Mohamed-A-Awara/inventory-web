# Putting the whole thing online

Three pieces, in this order: a database, the API, then the web app (and the
desktop app if you want it).

## 1. Database (MongoDB Atlas, free tier is enough)

1. Create a cluster, then a database user with a password you keep.
2. Network access: allow the API host. `0.0.0.0/0` works and is what most
   free hosts need, because their outbound IPs change.
3. Copy the connection string and add the database name before the `?`:

```
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/inventory?retryWrites=true&w=majority
```

## 2. API (Render, Railway, Fly, or any host that keeps a process alive)

1. New web service from the `inventory-api` repository.
2. Build `npm ci && npm run build`, start `npm start`.
3. Environment:
   - `NODE_ENV=production`
   - `MONGO_URI` the string above
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`: two different long random strings
     (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - `CORS_ORIGIN` the web app's URL, once you know it
4. Create the first admin, once, after the first deploy:

```bash
curl -X POST https://YOUR-API/api/auth/bootstrap-admin \
  -H 'Content-Type: application/json' \
  -d '{"name":"Your Name","email":"you@example.com","password":"a-long-password"}'
```

It refuses to run again once an admin exists, so this cannot be used to take over
a live system. Every other account is created from the Users screen.

Optional: run `npm run seed` **before** creating the admin if you want the demo
catalogue to show him around. It refuses to run with `NODE_ENV=production`
unless you also set `SEED_FORCE=true`, and it creates accounts with known
passwords, so do not leave those in place on a public deployment.

## 3. Web app (Vercel, Netlify, or GitHub Pages)

Vercel: import the `inventory-web` repository, framework Vite, and set

- `VITE_API_URL` = the API URL from step 2

`vercel.json` already rewrites every path to `index.html`.

GitHub Pages: the workflow builds and deploys on every push to `main`, but it
reads the API URL from a repository variable, so set it once:

```bash
gh variable set VITE_API_URL --repo Mohamed-A-Awara/inventory-web --body "https://YOUR-API"
```

Then re-run the `Build and deploy` workflow. Without that variable the site
loads but every request fails with a connection error.

Finally add the site's URL to the API's `CORS_ORIGIN` and redeploy the API.

## 4. Desktop app

The `Desktop build` workflow packages two Windows files on a Windows runner:

- `Makhzan Setup 0.1.0.exe`: an installer
- `Makhzan 0.1.0.exe`: a portable executable

Push a tag to build and publish them to a release:

```bash
git tag v0.1.1 && git push origin v0.1.1
```

The app reads its API URL from, in order: the `MAKHZAN_API_URL` environment
variable, a `config.json` next to the executable (`{ "apiUrl": "https://..." }`),
or `http://localhost:5000`. Ship a `config.json` beside the exe, or set the
variable, so it talks to your deployed API.

The packages are unsigned, so Windows SmartScreen will warn the first time. That
is expected without a code-signing certificate.

## Checklist

- [ ] Atlas cluster, database user, network rule
- [ ] API deployed with both JWT secrets and `MONGO_URI`
- [ ] First admin created through `bootstrap-admin`
- [ ] `VITE_API_URL` set for the web build
- [ ] Web URL added to the API's `CORS_ORIGIN`
- [ ] Tag pushed for the desktop release
