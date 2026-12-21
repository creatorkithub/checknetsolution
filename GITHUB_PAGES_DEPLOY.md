# Deploying CheckNetSolution to GitHub Pages

Your migrated blog is built as a fast, zero-backend static site with automated GitHub Actions deployment, legacy Blogger redirects, RSS feed, sitemap, and instant search.

## Option A: Host on Your Custom Domain (`checknetsolution.com`) — Recommended

1. **Create a GitHub repository** (e.g., `CheckNetSolution`).
2. **Add a `CNAME` file** inside `public/` containing a single line:
   ```
   checknetsolution.com
   ```
3. **Push this project to `main`**:
   ```bash
   git init
   git add .
   git commit -m "Initial CheckNetSolution migration from Blogger"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
   *(Optional: add `Backup/` to `.gitignore` if you don't want raw Blogger zip backups in your public repository.)*
4. **Enable GitHub Pages**:
   - Open **Settings → Pages → Build and deployment → Source → GitHub Actions**.
   - The included workflow (`.github/workflows/deploy.yml`) builds and deploys automatically on every push to `main`.
5. **Update DNS records** at your domain registrar (remove old Blogger records first):
   - Add 4 `A` records pointing `@` to GitHub Pages IPs:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - Add a `CNAME` record for `www` pointing to `<your-username>.github.io`.
6. Once DNS propagates, check **Enforce HTTPS** in **Settings → Pages**.

## Option B: Host on a Free GitHub Subpath (`https://<user>.github.io/<repo>/`)

Set `SITE_BASE: "/<repo>/"` in `.github/workflows/deploy.yml`, then push to `main`.

## SEO Migration Safety

Every old Blogger URL (`/2026/11/<slug>.html` and `/p/<slug>.html`) automatically generates a clean redirect page pointing to the new extensionless route (`/posts/<slug>/`), preserving search engine links and bookmarks!

## Useful Commands

- `npm run dev` — Generate pages and launch live localhost server
- `npm run build` — Generate pages and build production `dist/`
- `npm run preview` — Preview the production `dist/` build locally
