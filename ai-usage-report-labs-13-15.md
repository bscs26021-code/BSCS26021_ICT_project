# AI Usage Report — Capstone Project (Labs 13–15)

* **Student / Roll No:** Muhammad Shahzaib Sadiq (`BSCS26021`)
* **Project:** DocuPulse — RAG-based Chatbot Application (`BSCS26021_ICT_project`)
* **Course:** Applications of ICT — Capstone Project Part III

---

## Lab 13 & Lab 14: Backend & RAG Pipeline

* **Where AI Was Used:**
  * Assisted in understanding FastAPI endpoint structure, `.env` configuration, and troubleshooting integration between Groq, Pinecone, and Cloudflare.
* **What I Did Myself:**
  * Set up the local Python environment (`.venv`), created accounts and generated all five API keys, indexed documents into Pinecone, and tested the backend endpoints locally.

## Lab 15: Frontend Design & Vercel Deployment

* **Where AI Was Used:**
  * **Antigravity:** Generated the initial **DocuPulse** frontend separated into `public/index.html`, `public/style.css`, and `public/script.js`.
  * **AI Troubleshooting:** Helped diagnose `TypeError` DOM initialization crashes (`applyTheme` and unguarded event listeners), resolve UI clipping, and walk through the Vercel deployment checklist (Tasks 6–10).
* **What I Did Myself:**
  * Enforced the lab rule restricting edits strictly to the `public/` folder so backend files remained intact.
  * Reviewed and manually edited `public/index.html`, `public/style.css`, and `public/script.js` to understand and adjust the code.
  * Ran local verification on `http://127.0.0.1:8000` with `Ctrl+Shift+R`.
  * Verified `git status` and pushed the code to GitHub (`bscs26021-code/BSCS26021_ICT_project`).
  * Configured the Vercel project, entered all five environment variables safely without quotes, tested the live chatbot at `https://bscs-26021-ict-project.vercel.app`, noted follow-up session memory behavior, and captured the live screenshot for submission.