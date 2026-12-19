# Lab 15 Log Entry

* **Date:** December 14, 2026
* **Student / Roll No:** Muhammad Shahzaib Sadiq (`BSCS26021`)
* **Course:** Applications of ICT — Capstone Project Part III
* **Project:** DocuPulse (`BSCS26021_ICT_project`)

---

## 1. What I Asked Antigravity

* I asked Antigravity to design a clean, modern frontend for my RAG-based chatbot (**DocuPulse**).
* I instructed it to keep HTML, CSS, and JavaScript strictly separated into `public/index.html`, `public/style.css`, and `public/script.js`.
* I explicitly enforced the rule that no backend files (`main.py`, `requirements.txt`, `.env`, `.gitignore`) may be touched or modified.

## 2. What I Changed Myself (Manual Edits in `public/`)

1. **UI Text & Branding (`public/index.html`):** Reviewed and updated page title, placeholder text, and structure to make sure no inline CSS or JS remained.
2. **Styling & Layout (`public/style.css`):** Adjusted spacing, color variables, and theme styling so the sidebar and bottom chat composer fit cleanly without clipping.
3. **Frontend Logic (`public/script.js`):** Checked and maintained event listener wiring and null-safety around DOM elements and theme toggling.

## 3. What Went Wrong & How I Fixed It

* **Problem:** Strict DOM element assumptions in `public/script.js` (such as `applyTheme` referencing `theme-label` and unguarded `addEventListener` calls) caused JavaScript initialization crashes and layout/clipping bugs before the UI could finish rendering.
* **Fix:** Added null guards and safe DOM initialization inside `public/script.js`, cleaned up the layout CSS in `public/style.css`, and verified that all changes remained strictly inside the `public/` directory.

## 4. Testing & Vercel Deployment Notes

* **Local Test (Part B):** Verified the backend and updated `public/` frontend locally at `http://127.0.0.1:8000` with a hard refresh (`Ctrl+Shift+R`). Confirmed the layout, styles, and chat responses worked.
* **GitHub Push (Part C):** Verified via `git status` that only files inside `public/` changed and neither `.env` nor `.venv` were tracked. Pushed changes to `main` in `bscs26021-code/BSCS26021_ICT_project`.
* **Vercel Setup (Part D):**
  * Imported `BSCS26021_ICT_project` as `bscs-26021-ict-project` using the **FastAPI** framework preset and root directory `./`.
  * Added all five required environment variables without quotes: `GROQ_API_KEY`, `PINECONE_API_KEY`, `INDEX_NAME`, `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_API_TOKEN`.
  * Deployed live at `https://bscs-26021-ict-project.vercel.app`.
* **Live Testing (Task 10):** Tested the live site with real prompts (e.g., *"What is deep learning"*) and checked follow-up behavior in the same session, noting Vercel's known serverless memory limitation.

---

## 5. Submission Links

* **GitHub Repository:** https://github.com/bscs26021-code/BSCS26021_ICT_project
* **Live Vercel URL:** https://bscs-26021-ict-project.vercel.app