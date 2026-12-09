# Math Study Room

A phone-friendly study app for reading Jacob Lurie's *Higher Topos Theory* page by page. It is designed for a learner who is curious about topos theory but wants the tutor to rebuild school and undergraduate prerequisites whenever needed.

The study path uses the public 735-page arXiv version as its default pagination. The reading panel accepts your own PDF locally; the app does not include or redistribute the book. Page, notes, selected explanation level, and progress are saved in this browser. The learning path labels are a guide, not a replacement for the book's table of contents.

## What is in the first version

- Responsive reading room that works on a phone or desktop.
- Local PDF viewer and page navigation, plus a printed-book mode.
- Page markers, notes, and local progress tracking.
- Adaptive tutor controls: school math, gentle intuition, undergraduate, or formal proof-focused.
- Interactive category diagram showing objects, morphisms, and composition.
- A sample exercise with an explanation that steps back to ordinary routes and maps.
- Cloudflare Pages Function for live LLM tutoring. The API key stays on the server.
- Progressive Web App shell, so it can be added to a phone's home screen when hosted.

## Run locally

From this directory, start any static web server, for example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. The app works without a live API endpoint; the tutor uses built-in fallback explanations until the server function is deployed.

## Enable live tutor replies

Deploy this repository as a **Cloudflare Pages** project, with this directory as the project root and no build command. `functions/api/tutor.js` serves `/api/tutor`.

In Cloudflare Pages project settings, add `OPENAI_API_KEY` and a private `STUDY_ACCESS_CODE` as secret environment variables. Enter that access code in the app’s Settings. Optionally add `STUDY_MODEL` as a regular environment variable to select an API model available to your account. The default is `gpt-6-luna`, the cost-efficient model family. Redeploy after setting variables. Never put an API key in `app.js` or another browser file.

The function sends only the recent chat messages and the selected study mode, chapter, topic, and page number. It does not upload the imported PDF. To ask about an exact passage, paste the relevant excerpt into the tutor chat yourself.

## Publish from GitHub

Create a new GitHub repository called `math-study-app`, push this folder's contents, and connect the repository to Cloudflare Pages for the live tutor. A static GitHub Pages deployment can host the study room UI, but it cannot run the secure server-side tutor function by itself.

## Next steps

1. Make the book edition selectable and add an edition-specific page/section index.
2. Build interactive simplicial-set and horn-filling visualizations.
3. Add prerequisite lessons for sets, functions, equivalence relations, groups, and basic proof techniques.
4. Add durable export/import for notes and progress.
5. Add exercise history and an adaptive review queue.
