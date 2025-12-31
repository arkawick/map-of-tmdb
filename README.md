# Map of Everything

An interactive visualization of movies and TV shows positioned by viewer similarity using TMDB recommendation data, rendered with production-grade PIXI.js graphics.

![Content](https://img.shields.io/badge/content-movies%20%26%20TV-blue) ![Status](https://img.shields.io/badge/status-production-success) ![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- 🗺️ **Interactive Exploration** - Pan, zoom, and navigate through thousands of movies & TV shows
- 🎨 **Hierarchical Clustering** - Community-based color-coded grouping with d3-force
- 🔍 **Smart Search** - Find content by title with live autocomplete
- 🖼️ **High-Quality Images** - Movie and TV show posters from TMDB
- 📖 **Rich Metadata** - Synopses, genres, popularity stats, content type badges
- ⚡ **60 FPS Performance** - Sprite-based rendering with visibility culling (max 1000 nodes)
- 🎯 **Detail Panel** - Click any item to see full information
- 💫 **Smooth Animations** - Fluid transitions and hover effects
- 🎬 **Dual Content Types** - Movies and TV shows visualized together

## 📸 Screenshot

```
[Your visualization with colored communities, detail panel on left, search in top-right]
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js 14+** and npm
- **TMDB API Key** (free) - [Get one here](https://www.themoviedb.org/settings/api)
- **3GB free disk space** for data
- **Modern browser** with WebGL 2.0 support

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd map-of-everything

# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Edit .env and add your TMDB API key
# TMDB_API_KEY=your_actual_api_key_here
```

### Option A: Use Existing Data (Fast - 30 seconds)

If `public/data/processed/layout.compact.json` already exists:

```bash
npm run dev
# Open http://localhost:3000 or http://localhost:5173
```

### Option B: Generate Fresh Data (Full Pipeline)

```bash
# Full pipeline (all steps at once)
npm run full:tmdb

# OR run each step individually:

# Step 1: Collect movies & TV shows from TMDB (~30-60 min for 5000 items)
npm run collect:tmdb

# Step 2: Build similarity graph (~5 min)
npm run compute:tmdb

# Step 3: Generate hierarchical layout (~3 min)
npm run layout:tmdb

# Step 4: Copy to public folder
npm run copy:tmdb

# Step 5: Verify data integrity
npm run check:tmdb

# Step 6: Start development server
npm run dev
```

---

## ⚙️ Configuration

### 1. Content Limits

**File**: `.env`

```bash
# Maximum movies to collect
MAX_MOVIES=2500

# Maximum TV shows to collect
MAX_TV_SHOWS=2500

# Recommended values:
#   500  - Quick testing (10-15 min)
#  1000  - Small dataset (20-30 min)
#  2500  - Medium dataset (45-60 min) ← Default
#  5000  - Large dataset (90-120 min)
# 10000  - Very large (3-4 hours)
```

### 2. API Rate Limiting

**File**: `.env`

```bash
# Delay between TMDB API requests (milliseconds)
DELAY_MS=250

# Adjust based on your needs:
#  100  - Very fast (may hit rate limits)
#  250  - Default (recommended)
#  500  - Conservative (slower but safer)
# 1000  - Very safe (slowest)
```

### 3. TMDB API Key

**File**: `.env`

```bash
# Get your free API key from: https://www.themoviedb.org/settings/api
TMDB_API_KEY=your_actual_api_key_here

# IMPORTANT: Never commit your .env file to git!
```

### 4. Visual Settings

**File**: `src/lib/renderer-production.js`

```javascript
// Maximum nodes visible at once (Line 27)
this.MAX_VISIBLE_NODES = 1000; // 1000 = optimal 60fps

// Background color (Line 26)
this.BACKGROUND_COLOR = 0x000000; // 0x000000 = black

// Node sprite size (Line 25)
this.NODE_BASE_SIZE = 400; // Larger = smoother circles
```

### 5. Layout Density

**File**: `scripts/generate-layout-hierarchical.js`

```javascript
// Hierarchical levels (Line 28)
this.maxTier = 3; // 0-3 = 4 tiers total

// Spread/compactness (Line 31)
this.targetDensity = 0.00005; // Lower = more spread out

// World dimensions (Line 299)
const scale = 20000; // 20000x20000 world size
```

### 6. Recommendation Filter

**File**: `scripts/compute-similarity-recommendations.js`

```javascript
// Minimum rating to include recommendation (Line 32)
const MIN_RATING = 0; // 0 = include all

// Common values:
// 0  - All recommendations
// 10 - Only well-rated recommendations
// 50 - Only highly-rated recommendations
```

---

## 📁 Project Structure

```
map-of-everything/
├── src/
│   ├── App.vue                           # Main UI component
│   ├── lib/
│   │   └── renderer-production.js        # PIXI.js renderer with culling
│   └── main.js                           # Vue 3 entry point
│
├── scripts/
│   ├── collect-data-tmdb.js              # Fetch from TMDB API
│   ├── compute-similarity-tmdb.js        # Build recommendation graph
│   ├── generate-layout-hierarchical.js   # Hierarchical force layout
│   ├── check-data-tmdb.js                # Data validation utility
│   └── (old anime scripts preserved)     # AniList scripts for reference
│
├── data/
│   ├── raw/
│   │   └── tmdb_data.json                # Raw TMDB data
│   └── processed/
│       ├── graph.json                    # Similarity graph with communities
│       ├── communities.json              # Louvain clustering results
│       └── layout.compact.json           # Final positioned data
│
├── public/
│   └── data/processed/
│       └── layout.compact.json           # Production data (copied)
│
├── .env.example                          # Environment template
├── .env                                  # Your API keys (gitignored)
├── package.json                          # Dependencies and scripts
├── vite.config.js                        # Vite configuration
└── README.md                             # This file
```

---

## 🔄 Data Pipeline Explained

### Step 1: Data Collection (`npm run collect:tmdb`)

**Script**: `scripts/collect-data-tmdb.js`

**What it does**:
- Fetches popular movies and TV shows from TMDB REST API
- For each item, gets: title, poster, overview, genres, popularity, vote stats, recommendations
- Handles both movies and TV shows separately
- Saves to `data/raw/tmdb_data.json`

**Time**: ~30-60 minutes for 5,000 items (2,500 movies + 2,500 TV shows)
**Output**: Raw TMDB data with recommendations

**API Endpoints Used**:
- `/movie/popular` - Popular movies
- `/tv/popular` - Popular TV shows
- `/movie/{id}` - Movie details
- `/tv/{id}` - TV show details
- `/movie/{id}/recommendations` - Movie recommendations
- `/tv/{id}/recommendations` - TV show recommendations

**Rate Limiting**: 250ms delay between requests (configurable via `.env`)

### Step 2: Similarity Computation (`npm run compute:tmdb`)

**Script**: `scripts/compute-similarity-tmdb.js`

**What it does**:
1. Loads raw TMDB data
2. Builds undirected graph where:
   - **Nodes** = movies & TV shows
   - **Edges** = recommendation connections (weight = vote_average)
3. Applies **Louvain algorithm** for community detection
4. Calculates community statistics (genres, content types, popularity)
5. Saves graph with community assignments

**Time**: ~5 minutes
**Output**:
- `data/processed/graph.json` - Graph with communities
- `data/processed/communities.json` - Community info

**Algorithm**: Louvain modularity optimization

### Step 3: Hierarchical Layout (`node scripts/generate-layout-hierarchical.js`)

**Script**: `scripts/generate-layout-hierarchical.js`

**What it does**:
1. Creates hierarchical layout nodes (one per community initially)
2. Runs 4-tier force-directed layout:
   - **Tier 0**: Top-level communities (500 iterations)
   - **Tier 1-3**: Progressive subdivision (300 iterations each)
3. Assigns **HSL hues** to communities for coloring
4. Maps anime to layout positions
5. Outputs compact JSON format

**Time**: ~2 minutes
**Output**: `data/processed/layout.compact.json`

**Forces Used**:
- `forceLink` - Keeps connected anime close
- `forceManyBody` - Prevents overlap
- `forceCenter` - Centers the graph

### Step 4: Compact Data Format

**File**: `data/processed/layout.compact.json`

```json
{
  "nodes": [
    {
      "id": "movie_550",
      "t": "Fight Club",                 // Title
      "et": "Fight Club",                // Original title
      "g": ["Drama", "Thriller"],        // Genres array
      "p": 68950,                        // Popularity score
      "c": 0,                            // Community ID
      "h": 86,                           // Hue (0-360 degrees)
      "x": 9825,                         // X position (0-20000)
      "y": 12058,                        // Y position (0-20000)
      "img": "https://image.tmdb.org/t/p/w500/...", // Poster URL
      "desc": "<p>A ticking-time-bomb...</p>"       // HTML overview
    }
  ],
  "edges": [
    ["movie_550", "movie_807", 85.5]     // [source, target, weight]
  ],
  "bounds": {
    "width": 20000,
    "height": 20000
  }
}
```

**Field Abbreviations** (for file size):
- `t` = title
- `et` = englishTitle
- `g` = genres
- `p` = popularity
- `c` = community
- `h` = hue
- `img` = coverImage
- `desc` = description

---

## 🎮 Usage

### Controls

| Action | Control |
|--------|---------|
| **Pan** | Click + Drag |
| **Zoom** | Mouse Wheel / Pinch |
| **Search** | Type in top-right search box |
| **Select Content** | Click any dot |
| **Close Detail** | Click X or click same item again |
| **Reset View** | Click "Reset View" button |
| **Hover Preview** | Mouse over any dot |

### Search

- Type any part of movie or TV show title
- Shows top 50 matches
- Click result to focus and open detail panel

### Detail Panel

Shows when you click a movie or TV show:
- **Type Badge** - Movie or TV indicator
- **Poster Image** - Full cover art
- **Synopsis** - Scrollable overview
- **Genres** - All genre tags
- **Statistics** - Type, popularity, community cluster

---

## 🛠️ Development

### Run Development Server

```bash
npm run dev
```

- URL: http://localhost:3000 (or next available port)
- Hot Module Replacement (HMR) enabled
- Auto-reloads on file changes

### Build for Production

```bash
npm run build
```

- Output: `dist/` folder
- Optimized and minified
- Bundle size: ~343 KB (107 KB gzipped)

### Preview Production Build

```bash
npm run preview
```

- Serves the `dist/` folder
- Test production optimizations

### Available Scripts

| Script | Command |
|--------|---------|
| Development server | `npm run dev` |
| Production build | `npm run build` |
| Preview build | `npm run preview` |
| Collect data | `npm run collect` |
| Compute graph | `npm run compute` |
| Generate layout | `node scripts/generate-layout-hierarchical.js` |
| Check data | `node check-data.js` |

---

## 🐛 Troubleshooting

### Problem: "Failed to load data" on page load

**Cause**: Missing `public/data/processed/layout.compact.json`

**Solution**:
```bash
cp data/processed/layout.compact.json public/data/processed/
# Windows: copy data\processed\layout.compact.json public\data\processed\
```

### Problem: Map shows nothing initially, only after clicking "Reset View"

**Cause**: Viewport positioning issue

**Solution**: Hard refresh browser
- Windows/Linux: `Ctrl + Shift + R`
- Mac: `Cmd + Shift + R`

### Problem: Rate limiting from AniList

**Symptoms**: Collection script fails with 429 errors

**Solution**: Increase delay in `collect-data-recommendations.js`:
```javascript
const DELAY_MS = 1000; // Increase from 800
```

### Problem: Out of memory during collection

**Symptoms**: Node.js crashes with heap error

**Solution**: Reduce dataset size:
```javascript
const MAX_ANIME = 2500; // Reduce from 5000
```

Or increase Node memory:
```bash
node --max-old-space-size=4096 scripts/collect-data-recommendations.js
```

### Problem: Layout looks too clustered

**Cause**: Target density too high

**Solution**: Edit `generate-layout-hierarchical.js`:
```javascript
this.targetDensity = 0.00003; // Lower = more spread (was 0.00005)
```

Then regenerate layout:
```bash
node scripts/generate-layout-hierarchical.js
cp data/processed/layout.compact.json public/data/processed/
```

### Problem: Tooltip not showing when detail panel is open

**Cause**: Outdated code

**Solution**: This should be fixed in latest version. Tooltip shows on hover even when panel is open.

### Problem: Low FPS / Laggy performance

**Solutions**:
1. Reduce visible nodes in `renderer-production.js`:
   ```javascript
   this.MAX_VISIBLE_NODES = 500; // Reduce from 1000
   ```

2. Use smaller dataset (1000-2500 items in .env)

3. Close other browser tabs

4. Disable browser extensions

5. Use Chrome/Edge (best WebGL performance)

---

## 🎯 Performance

- **Rendering**: 60 FPS with 1000 visible nodes
- **Data Loading**: <1 second for 5000+ items
- **Memory**: ~150 MB typical usage
- **Visibility Culling**: Only renders nodes in viewport
- **Sprite-Based**: Reuses textures for performance

---

## 💻 Technology Stack

### Frontend
- **Vue 3** - Reactive UI framework
- **Vite** - Build tool with HMR
- **PIXI.js v8** - WebGL rendering engine
- **pixi-viewport** - Pan/zoom controls

### Data Processing
- **d3-force** - Force-directed graph layout
- **graphology** - Graph data structure
- **graphology-communities-louvain** - Community detection
- **axios** - HTTP client for TMDB API
- **dotenv** - Environment variable management

### Data Source
- **TMDB REST API** - Movie and TV show metadata, recommendations, images
- Free API with 500,000+ movies and 100,000+ TV shows

---

## 🌐 Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Recommended |
| Edge | 90+ | ✅ Recommended |
| Firefox | 88+ | ✅ Supported |
| Safari | 14+ | ✅ Supported |

**Requirements**:
- WebGL 2.0 support
- ES6+ JavaScript
- Modern CSS (backdrop-filter, flexbox)

---

## 📚 Further Reading

- **[ADAPTATION_GUIDE.md](ADAPTATION_GUIDE.md)** - Original anime to TMDB migration guide
- **[CONFIGURATION.md](CONFIGURATION.md)** - Detailed configuration guide (anime-specific, adapt for TMDB)
- **[QUICK_START.md](QUICK_START.md)** - Fast-track getting started (anime-specific, adapt for TMDB)
- **[TMDB API Docs](https://developers.themoviedb.org/3)** - TMDB REST API reference
- **[PIXI.js Docs](https://pixijs.com/guides)** - Rendering engine documentation

---

## 🤝 Contributing

Contributions welcome! Areas for improvement:

- Genre filters
- Year/release date timeline
- Mobile touch controls
- Additional data sources (OMDb, Trakt, IMDb)
- Performance optimizations
- Accessibility features
- Content type filters (movies only, TV only)
- Rating filters (vote average, popularity)

---

## 🏷️ TMDB Attribution

**IMPORTANT**: This project uses data from The Movie Database (TMDB). As per TMDB's [terms of use](https://www.themoviedb.org/terms-of-use), you must:

1. **Display TMDB attribution** - The UI includes "Data provided by TMDB" with their logo in the bottom-left corner
2. **Link to TMDB** - The logo links to https://www.themoviedb.org
3. **Not claim ownership** - All movie and TV show data belongs to TMDB

**Attribution is already included in the UI** (`src/App.vue`). Do not remove it.

For more information: https://www.themoviedb.org/about/logos-attribution

---

## 📜 License

MIT License - feel free to use for your own projects!

**Note**: The MIT license applies to this code only. TMDB data is subject to TMDB's terms of use.

---

## 🙏 Credits

- **Data**: [TMDB](https://www.themoviedb.org/) - The Movie Database with 500k+ movies and TV shows
- **Inspiration**: [MAL-Map](https://github.com/platers/MAL-Map) - Similar visualization for MyAnimeList
- **Original Architecture**: Based on anime visualization using AniList API
- **Layout Algorithm**: Hierarchical force-directed layout via d3-force

---

## 📧 Support

- **Issues**: Report bugs or request features on [GitHub Issues](https://github.com/your-username/map-of-everything/issues)
- **Discussions**: Ask questions on [GitHub Discussions](https://github.com/your-username/map-of-everything/discussions)
- **TMDB**: Data source at [themoviedb.org](https://www.themoviedb.org)
- **API Key**: Get your free TMDB API key at [TMDB Settings](https://www.themoviedb.org/settings/api)

---

**Made with ❤️ for movie and TV enthusiasts worldwide**
