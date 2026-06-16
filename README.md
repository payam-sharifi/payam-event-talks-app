# BigQuery Pulse - Release Notes Dashboard

A modern, responsive, and aesthetically stunning web application built with **Python Flask** and **Vanilla HTML, CSS, and JS**. It tracks, processes, and displays Google Cloud BigQuery release notes in real-time, offering granular filtering, full-text searching, and the ability to tweet specific updates directly.

## 🚀 Key Features

* **Granular Feed Parsing**: Instead of displaying dates as single entries, the app parses the underlying HTML and splits the updates by their individual headers (e.g. `Feature`, `Issue`, `Announcement`, `Breaking`), making each update its own card.
* **Premium Glassmorphism Design**: Features a beautiful dark-mode theme, customizable glowing gradients, dynamic badge tags, card micro-animations, and styled native HTML Dialog overlays.
* **Real-time Search & Filters**: Live search matching on description or tags, and interactive category pills showing count metrics for every category.
* **Tweet Composer Modal**: Allows you to select any update and compose a tweet about it. It includes an intelligent default message template, character-count indicators, a live visual rendering preview (mirroring a social post layout), and automated character limit warnings.
* **Declarative Dialog Dismissal**: Employs the modern HTML5 `<dialog>` component with the `closedby="any"` attribute and a JavaScript backdrop-click coordinate fallback mechanism to ensure a smooth, cross-browser light-dismiss experience.
* **Refresh Support**: A simple refresh action featuring a loading skeleton and a clean, responsive spinner.

## 📁 File Structure

* [app.py](file:///Users/negin-payam/desktop/agy-cli-projects/app.py): The core Flask server. Handles cache storage, XML request fetching, parsing logic, and serving endpoints.
* [templates/index.html](file:///Users/negin-payam/desktop/agy-cli-projects/templates/index.html): The structural layout featuring skeletons, search wrappers, stat snap cards, and the native tweet composer modal.
* [static/css/style.css](file:///Users/negin-payam/desktop/agy-cli-projects/static/css/style.css): The CSS system containing layout definitions, neon color variables, transitions, scrollbars, and keyframe shimmer routines.
* [static/js/main.js](file:///Users/negin-payam/desktop/agy-cli-projects/static/js/main.js): The frontend script orchestrating state variables, dynamic DOM template injections, search/filter handlers, dialog fallbacks, and the Twitter web intent builder.

## ⚙️ Running Locally

1. **Install dependencies**:
   ```bash
   pip install flask beautifulsoup4
   ```

2. **Launch the development server**:
   ```bash
   python app.py
   ```

3. Open **`http://127.0.0.1:5000`** in your browser.
