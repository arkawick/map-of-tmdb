# Quick Start Guide

Get your movie & TV show map running in **5 minutes** or less!

## ⚡ TL;DR

```bash
# Install
npm install

# Add TMDB API key to .env file
cp .env.example .env
# Edit .env and add your API key

# Run with existing data (30 sec)
npm run dev
```

**OR** generate fresh data:

```bash
# Full automated pipeline
npm run full:tmdb
```

Then open **http://localhost:5173** 🎉

---

## 📦 Prerequisites

- **Node.js 14+** - [Download here](https://nodejs.org/)
- **TMDB API Key** (free) - [Get it here](https://www.themoviedb.org/settings/api)
- **3GB free space** - For movie & TV data
- **Modern browser** - Chrome, Firefox, Edge, Safari

---

## 🚀 Installation (2 minutes)

```bash
# Clone repository
git clone <your-repo-url>
cd map-of-everything

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Edit .env and add your TMDB API key
# Get your free key from: https://www.themoviedb.org/settings/api
```

Done! Now choose your path:

---

## Path A: Use Existing Data (Fast)

**Best for**: Testing, development, quick demo

**Time**: 30 seconds

If you already have `public/data/processed/layout.compact.json`:

```bash
npm run dev
```

Open **http://localhost:5173** (or URL shown in terminal)

✅ **Skip to [Using the Map](#using-the-map)**

---

## Path B: Generate Fresh Data (Complete)

**Best for**: Production, latest data, customization

**Time**: ~40-70 minutes total

### Option 1: Full Automated Pipeline (Recommended)

```bash
npm run full:tmdb
```

What it does:
- Collects 5,000 items (2,500 movies + 2,500 TV shows)
- Builds recommendation graph
- Generates layout
- Copies to public folder
- Starts dev server automatically

**Sit back and relax! Progress shown for each step.**

### Option 2: Step-by-Step

### Step 1: Collect TMDB Data (30-60 min)

```bash
npm run collect:tmdb
```

What it does:
- Fetches popular movies and TV shows from TMDB
- Gets titles, posters, overviews, genres, recommendations
- Saves to `data/raw/tmdb_data.json`

**Progress shown. Takes longer than anime due to API rate limiting.**

### Step 2: Compute Similarity Graph (5 min)

```bash
npm run compute:tmdb
```

What it does:
- Builds recommendation graph
- Detects 25+ communities (Louvain algorithm)
- Calculates community statistics
- Saves to `data/processed/graph.json`

### Step 3: Generate Layout (3 min)

```bash
npm run layout:tmdb
```

What it does:
- Runs 4-tier hierarchical layout
- Assigns colors to communities
- Positions 5,000 items in 20000×20000 world
- Saves to `data/processed/layout.compact.json`

### Step 4: Copy to Public Folder

```bash
npm run copy:tmdb
```

What it does:
- Copies layout data to public folder for the web app

### Step 5: Verify Data (Optional)

```bash
npm run check:tmdb
```

What it does:
- Validates all data files
- Shows statistics (movie/TV counts, communities, file sizes)
- Helps debug any issues

### Step 6: Start Server

```bash
npm run dev
```

Open the URL shown in terminal!

---

## 🎮 Using the Map

### Controls

| Action | How To |
|--------|--------|
| **Zoom** | Scroll wheel |
| **Pan** | Click + drag |
| **Preview** | Hover over dot |
| **Details** | Click dot |
| **Search** | Type in top-right box |
| **Reset** | Click "Reset View" button |
| **Close panel** | Click X or same item again |

### Quick Tips

1. **Start zoomed out** - See colored communities
2. **Search your favorites** - Find specific movies/shows instantly
3. **Explore clusters** - Similar content is grouped together
4. **Click for details** - Full info appears on left
5. **Hover while browsing** - Tooltip still works!
6. **Type badges** - Blue = Movie, Purple = TV

### What You're Seeing

- **Colors** = Different communities (genre/theme clusters)
- **Size** = Popularity (bigger = more popular)
- **Position** = Similarity (closer = more similar recommendations)
- **Badges** = Content type (Movie or TV)

---

## ⚙️ Quick Customization

### Want Fewer/More Content?

Edit `.env` file:

```bash
MAX_MOVIES=2500      # Change this number
MAX_TV_SHOWS=2500    # Change this number
```

**Values:**
- 500 each = Quick test (15-20 min)
- 1000 each = Small dataset (30 min)
- 2500 each = Default (60 min)
- 5000 each = Large (120 min)

Then re-run: `npm run full:tmdb`

### Want Different Colors?

Edit `src/lib/renderer-production.js` **line 26**:

```javascript
this.BACKGROUND_COLOR = 0x000000;  // Black
// Try: 0x2c2620 (brown), 0x1a1a2e (blue)
```

Refresh browser to see changes.

### Want Bigger/Smaller Dots?

Edit `src/lib/renderer-production.js` **line 25**:

```javascript
this.NODE_BASE_SIZE = 400;  // Default
// Try: 200 (smaller), 800 (larger)
```

Refresh browser.

---

## 🐛 Common Issues

### Issue: "Failed to load data"

**Cause**: Missing data file

**Fix**:
```bash
npm run copy:tmdb
```

### Issue: "TMDB_API_KEY not set"

**Cause**: Missing or invalid API key

**Fix**:
1. Get API key from https://www.themoviedb.org/settings/api
2. Edit `.env` file and add: `TMDB_API_KEY=your_key_here`

### Issue: Map is blank on load

**Cause**: Browser cache

**Fix**: Hard refresh
- Windows/Linux: `Ctrl + Shift + R`
- Mac: `Cmd + Shift + R`

### Issue: Collection too slow

**Cause**: Default 5,000 items takes 30-60 minutes

**Fix**: Reduce item count in `.env`
```bash
MAX_MOVIES=500
MAX_TV_SHOWS=500
```

### Issue: Rate limiting errors (429)

**Cause**: Too many requests to TMDB

**Fix**: Increase delay in `.env`
```bash
DELAY_MS=500  # Increase from 250
```

### Issue: Out of memory

**Cause**: Large dataset, low RAM

**Fix**: Reduce items in `.env` or increase Node memory
```bash
node --max-old-space-size=4096 scripts/collect-data-tmdb.js
```

---

## 📊 What Gets Collected

For each movie/TV show:
- ✅ Title (original + English)
- ✅ Poster image (high quality)
- ✅ Overview/synopsis
- ✅ Genres
- ✅ Popularity score
- ✅ Vote average & count
- ✅ Top 25 recommendations
- ✅ Release date / first air date
- ✅ Runtime (movies) or episode count (TV)

---

## 🎯 Performance

- **Rendering**: 60 FPS with 1000 visible nodes
- **Load time**: <1 second for 5,000 items
- **Memory**: ~150 MB
- **Works on**: Any modern laptop/desktop

---

## 📚 Next Steps

**For more control:**
- **[CONFIGURATION.md](CONFIGURATION.md)** - All settings explained
- **[README.md](README.md)** - Full documentation

**For development:**
- **Build for production**: `npm run build`
- **Preview build**: `npm run preview`

**For help:**
- **GitHub Issues** - Report bugs
- **Check browser console** (F12) - See errors

---

## 💡 Pro Tips

1. **Search is powerful** - Type partial names, works for movies and TV shows
2. **Communities are smart** - Action movies cluster together, dramas together, etc.
3. **Hover works everywhere** - Even when detail panel is open
4. **Type badges help** - Blue badges = Movies, Purple badges = TV shows
5. **Zoom in for clarity** - See individual titles better
6. **Mix of content** - Movies and TV shows are visualized together

---

## 🎨 Example Clusters You'll See

- **Action Blockbusters** - Marvel, Fast & Furious, Mission Impossible
- **Sci-Fi Epics** - Star Wars, Star Trek, The Matrix
- **Crime/Thriller** - Breaking Bad, The Godfather, Goodfellas
- **Comedy** - The Office, Friends, Superbad
- **Fantasy** - Lord of the Rings, Game of Thrones, Harry Potter

---

## 🏷️ Important: TMDB Attribution

This project displays **"Data provided by TMDB"** with the TMDB logo in the bottom-left corner of the map. This is required by TMDB's terms of use.

**Do not remove this attribution** - it's required to use TMDB data legally.

Learn more: https://www.themoviedb.org/about/logos-attribution

---

## That's It!

You're ready to explore the movie & TV universe! 🌟

**Questions?** Check [README.md](README.md) or open an issue.

**Happy exploring!** 🎉
