# Sync `radhakishan404/linepop` → `rkcodex/linepop`

**Source of truth:** [radhakishan404/linepop](https://github.com/radhakishan404/linepop)  
**Deploy mirror:** [rkcodex/linepop](https://github.com/rkcodex/linepop)

Develop and merge on **radhakishan404/linepop** `main`. The mirror repo stays in sync for Vercel/Cloudflare tied to the rkcodex account.

---

## One-time setup (rkcodex account)

### 1. Create the mirror repo (empty)

Log in to GitHub as **rkcodex**, then either:

**Web:** New repository → name `linepop` → **Public** → **do not** add README, `.gitignore`, or license (keeps history clean).

**CLI (as rkcodex):**

```bash
gh auth login
gh repo create rkcodex/linepop --public --description "Mirror of radhakishan404/linepop for deploy"
```

### 2. Fine-grained personal access token (rkcodex)

1. GitHub → **Settings** → **Developer settings** → **Fine-grained tokens** → **Generate**.
2. Resource owner: **rkcodex**.
3. Repository access: **Only select** → `linepop`.
4. Permissions: **Contents** → Read and write.
5. Copy the token (shown once).

### 3. Add secret on the source repo (radhakishan404)

1. Open [radhakishan404/linepop → Settings → Secrets and variables → Actions](https://github.com/radhakishan404/linepop/settings/secrets/actions).
2. **New repository secret**
   - Name: `RKCODEX_PAT`
   - Value: the rkcodex token from step 2.

### 4. First sync

Push any commit to `main` on **radhakishan404/linepop**, or run **Actions → Mirror to rkcodex → Run workflow**.

---

## Optional: push from your laptop to both remotes

```bash
git remote add rkcodex https://github.com/rkcodex/linepop.git   # once
git push origin main
git push rkcodex main   # needs rkcodex credentials or PAT
```

Keep **origin** = `radhakishan404/linepop` only.

---

## If push fails (unrelated histories)

If `rkcodex/linepop` was created with a README, reset it once **as rkcodex**:

```bash
git clone https://github.com/radhakishan404/linepop.git
cd linepop
git remote add rkcodex https://github.com/rkcodex/linepop.git
git push rkcodex main --force-with-lease
```

Then rely on the GitHub Action for future syncs.

---

## Vercel / hosting

Connect the deploy project to **rkcodex/linepop** `main`. Each successful mirror run updates that branch and triggers a new deploy.
