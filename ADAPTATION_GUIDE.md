# Adaptation Guide: From Anime Map to Universal Entertainment Map

How to adapt this project to visualize movies, TV shows, and all entertainment content.

## Table of Contents

- [Data Source Options](#data-source-options)
- [Recommended: TMDB Approach](#recommended-tmdb-approach)
- [Alternative: IMDb Approach](#alternative-imdb-approach)
- [Files to Modify](#files-to-modify)
- [Step-by-Step Migration](#step-by-step-migration)
- [Code Examples](#code-examples)

---

## Data Source Options

### Option 1: TMDB (The Movie Database) ⭐ RECOMMENDED

**Pros:**
- ✅ Free API with generous limits (40 requests/10 seconds)
- ✅ Official recommendations endpoint
- ✅ Both movies AND TV shows
- ✅ High-quality images (posters, backdrops)
- ✅ Rich metadata (cast, crew, genres, ratings)
- ✅ Well-documented REST API
- ✅ No authentication required for basic use

**Cons:**
- ❌ Not as comprehensive as IMDb
- ❌ Rate limits (but reasonable)

**Best for**: General entertainment map with movies + TV shows

### Option 2: OMDb API (IMDb Wrapper)

**Pros:**
- ✅ IMDb data
- ✅ Simple REST API
- ✅ Good for basic info

**Cons:**
- ❌ Paid API for high volume
- ❌ No recommendations endpoint
- ❌ Limited free tier (1000 requests/day)

**Best for**: IMDb-specific data, small projects

### Option 3: IMDb Datasets

**Pros:**
- ✅ Complete IMDb data
- ✅ Free (Creative Commons)
- ✅ Millions of titles

**Cons:**
- ❌ No recommendations data
- ❌ Must build similarity yourself
- ❌ Large files (GB), complex processing
- ❌ No API (just TSV files)

**Best for**: Research projects, offline processing

### Option 4: Trakt.tv

**Pros:**
- ✅ User-based recommendations
- ✅ Good social features
- ✅ Free API

**Cons:**
- ❌ Requires OAuth
- ❌ Smaller dataset than TMDB
- ❌ More complex auth flow

---

## Recommended: TMDB Approach

I'll show you how to adapt the project for **TMDB** (easiest and most complete).

### What You'll Get

- **~500,000+ movies**
- **~100,000+ TV shows**
- Recommendations for each
- Genres, ratings, popularity
- High-quality posters
- Overviews/synopses

### API Setup

1. **Get API Key** (free):
   - Visit https://www.themoviedb.org/
   - Create account
   - Go to Settings → API → Request API Key
   - Choose "Developer" option
   - Fill out form (personal use is fine)
   - Copy your API key

2. **Test API**:
   ```bash
   curl "https://api.themoviedb.org/3/movie/popular?api_key=YOUR_KEY"
   ```

### Rate Limits

- **40 requests per 10 seconds** (free)
- **~100,000 requests per day**

For 5,000 movies + 25 recommendations each = ~6,250 requests = ~3 minutes with delays.

---

## Files to Modify

### Core Changes Needed

| File | What to Change |
|------|----------------|
| `scripts/collect-data-*.js` | API calls, data structure |
| `scripts/compute-similarity-*.js` | Minor (maybe content types) |
| `scripts/generate-layout-*.js` | None (same algorithm) |
| `src/App.vue` | UI labels, content types |
| `src/lib/renderer-production.js` | None (same renderer) |

### New Files to Create

1. `scripts/collect-data-tmdb.js` - TMDB data collection
2. `scripts/compute-similarity-tmdb.js` - Build graph with movies+TV
3. `.env` - Store API key securely

---

## Step-by-Step Migration

### Step 1: Setup Environment

Create `.env` file:
```bash
TMDB_API_KEY=your_api_key_here
```

Install dotenv:
```bash
npm install dotenv
```

Add to `.gitignore`:
```
.env
```

### Step 2: Create TMDB Collection Script

Create `scripts/collect-data-tmdb.js`:

```javascript
require('dotenv').config();
const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_API = 'https://api.themoviedb.org/3';
const DATA_DIR = path.join(__dirname, '../data/raw');

// Configuration
const MAX_MOVIES = 2500;
const MAX_TV_SHOWS = 2500;
const TOTAL_ITEMS = MAX_MOVIES + MAX_TV_SHOWS;
const DELAY_MS = 250; // 4 requests/second = safe
const RECOMMENDATIONS_LIMIT = 20;

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function makeRequest(url, params = {}) {
  try {
    const response = await axios.get(url, {
      params: {
        api_key: TMDB_API_KEY,
        ...params
      }
    });
    return response.data;
  } catch (error) {
    console.error(`Request failed: ${error.message}`);
    if (error.response?.status === 429) {
      console.log('Rate limited, waiting 10 seconds...');
      await sleep(10000);
      return makeRequest(url, params);
    }
    throw error;
  }
}

async function fetchPopularMovies(maxMovies) {
  console.log(`\nFetching top ${maxMovies} movies...`);
  const movies = [];
  let page = 1;

  while (movies.length < maxMovies) {
    console.log(`Movies: Page ${page}, collected ${movies.length}...`);

    const data = await makeRequest(`${TMDB_API}/movie/popular`, { page });

    for (const movie of data.results) {
      if (movies.length >= maxMovies) break;

      // Get detailed info including recommendations
      await sleep(DELAY_MS);

      const details = await makeRequest(`${TMDB_API}/movie/${movie.id}`);
      const recommendations = await makeRequest(
        `${TMDB_API}/movie/${movie.id}/recommendations`
      );

      movies.push({
        id: `movie-${movie.id}`,
        tmdb_id: movie.id,
        type: 'movie',
        title: movie.title,
        original_title: movie.original_title,
        overview: movie.overview,
        poster_path: movie.poster_path
          ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
          : null,
        backdrop_path: movie.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
          : null,
        genres: details.genres?.map(g => g.name) || [],
        release_date: movie.release_date,
        popularity: movie.popularity,
        vote_average: movie.vote_average,
        vote_count: movie.vote_count,
        runtime: details.runtime,
        recommendations: recommendations.results
          .slice(0, RECOMMENDATIONS_LIMIT)
          .map(r => ({
            id: `movie-${r.id}`,
            title: r.title,
            popularity: r.popularity
          }))
      });

      // Save progress every 100 items
      if (movies.length % 100 === 0) {
        await fs.writeFile(
          path.join(DATA_DIR, 'tmdb_movies_partial.json'),
          JSON.stringify(movies, null, 2)
        );
      }
    }

    page++;
    await sleep(DELAY_MS);
  }

  return movies;
}

async function fetchPopularTVShows(maxShows) {
  console.log(`\nFetching top ${maxShows} TV shows...`);
  const shows = [];
  let page = 1;

  while (shows.length < maxShows) {
    console.log(`TV Shows: Page ${page}, collected ${shows.length}...`);

    const data = await makeRequest(`${TMDB_API}/tv/popular`, { page });

    for (const show of data.results) {
      if (shows.length >= maxShows) break;

      await sleep(DELAY_MS);

      const details = await makeRequest(`${TMDB_API}/tv/${show.id}`);
      const recommendations = await makeRequest(
        `${TMDB_API}/tv/${show.id}/recommendations`
      );

      shows.push({
        id: `tv-${show.id}`,
        tmdb_id: show.id,
        type: 'tv',
        title: show.name,
        original_title: show.original_name,
        overview: show.overview,
        poster_path: show.poster_path
          ? `https://image.tmdb.org/t/p/w500${show.poster_path}`
          : null,
        backdrop_path: show.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${show.backdrop_path}`
          : null,
        genres: details.genres?.map(g => g.name) || [],
        first_air_date: show.first_air_date,
        popularity: show.popularity,
        vote_average: show.vote_average,
        vote_count: show.vote_count,
        number_of_seasons: details.number_of_seasons,
        number_of_episodes: details.number_of_episodes,
        recommendations: recommendations.results
          .slice(0, RECOMMENDATIONS_LIMIT)
          .map(r => ({
            id: `tv-${r.id}`,
            title: r.name,
            popularity: r.popularity
          }))
      });

      if (shows.length % 100 === 0) {
        await fs.writeFile(
          path.join(DATA_DIR, 'tmdb_tv_partial.json'),
          JSON.stringify(shows, null, 2)
        );
      }
    }

    page++;
    await sleep(DELAY_MS);
  }

  return shows;
}

async function main() {
  console.log('=== TMDB Data Collection ===\n');

  if (!TMDB_API_KEY) {
    console.error('ERROR: TMDB_API_KEY not found in .env file');
    process.exit(1);
  }

  await ensureDir(DATA_DIR);

  // Fetch movies
  const movies = await fetchPopularMovies(MAX_MOVIES);
  console.log(`\n✓ Collected ${movies.length} movies`);

  // Fetch TV shows
  const tvShows = await fetchPopularTVShows(MAX_TV_SHOWS);
  console.log(`✓ Collected ${tvShows.length} TV shows`);

  // Combine
  const allContent = [...movies, ...tvShows];
  console.log(`\n✓ Total content: ${allContent.length} items`);

  // Save
  await fs.writeFile(
    path.join(DATA_DIR, 'tmdb_all_content.json'),
    JSON.stringify(allContent, null, 2)
  );

  console.log('\n=== Collection Complete! ===');
  console.log(`Saved to: data/raw/tmdb_all_content.json`);
}

main().catch(console.error);
```

### Step 3: Create TMDB Similarity Script

Create `scripts/compute-similarity-tmdb.js`:

```javascript
const Graph = require('graphology');
const louvain = require('graphology-communities-louvain');
const fs = require('fs').promises;
const path = require('path');

const RAW_DIR = path.join(__dirname, '../data/raw');
const PROCESSED_DIR = path.join(__dirname, '../data/processed');

async function buildGraph() {
  console.log('Loading TMDB data...');

  const data = JSON.parse(
    await fs.readFile(path.join(RAW_DIR, 'tmdb_all_content.json'), 'utf-8')
  );

  console.log(`Loaded ${data.length} items`);

  const graph = new Graph({ type: 'undirected' });

  // Add all content as nodes
  data.forEach(item => {
    graph.addNode(item.id, {
      title: item.title,
      originalTitle: item.original_title,
      type: item.type, // 'movie' or 'tv'
      genres: item.genres || [],
      popularity: item.popularity,
      voteAverage: item.vote_average,
      voteCount: item.vote_count,
      posterPath: item.poster_path,
      overview: item.overview,
      releaseDate: item.release_date || item.first_air_date
    });
  });

  console.log(`Added ${graph.order} nodes`);

  // Add edges from recommendations
  let edgeCount = 0;
  const contentMap = new Map(data.map(c => [c.id, c]));

  data.forEach(item => {
    if (!item.recommendations) return;

    item.recommendations.forEach(rec => {
      if (!contentMap.has(rec.id)) return;
      if (graph.hasEdge(item.id, rec.id)) return;

      try {
        // Weight by recommendation popularity
        const weight = Math.log(rec.popularity + 1);
        graph.addEdge(item.id, rec.id, { weight });
        edgeCount++;
      } catch (err) {
        // Edge already exists
      }
    });
  });

  console.log(`Added ${edgeCount} edges`);

  // Community detection
  console.log('\nDetecting communities...');
  louvain.assign(graph);

  const communities = new Map();
  graph.forEachNode((node, attr) => {
    const comm = attr.community;
    if (!communities.has(comm)) {
      communities.set(comm, []);
    }
    communities.get(comm).push(node);
  });

  console.log(`Found ${communities.size} communities`);

  // Save graph
  const output = {
    nodes: [],
    edges: []
  };

  graph.forEachNode((node, attr) => {
    output.nodes.push({
      id: node,
      title: attr.title,
      originalTitle: attr.originalTitle,
      type: attr.type,
      genres: attr.genres,
      popularity: attr.popularity,
      voteAverage: attr.voteAverage,
      voteCount: attr.voteCount,
      posterPath: attr.posterPath,
      overview: attr.overview,
      releaseDate: attr.releaseDate,
      community: attr.community
    });
  });

  graph.forEachEdge((edge, attr, source, target) => {
    output.edges.push({
      source,
      target,
      weight: attr.weight
    });
  });

  await fs.writeFile(
    path.join(PROCESSED_DIR, 'tmdb_graph.json'),
    JSON.stringify(output, null, 2)
  );

  console.log('\n✓ Graph saved to data/processed/tmdb_graph.json');

  return output;
}

async function main() {
  console.log('=== TMDB Similarity Computation ===\n');
  await buildGraph();
  console.log('\n=== Complete! ===');
}

main().catch(console.error);
```

### Step 4: Update Layout Script

**Option A**: Use existing hierarchical layout script (works as-is!)

Just point it to the TMDB graph:

```javascript
// In generate-layout-hierarchical.js
// Change line 272:
const graphPath = path.join(PROCESSED_DIR, 'tmdb_graph.json');
```

**Option B**: Create TMDB-specific version:

```bash
cp scripts/generate-layout-hierarchical.js scripts/generate-layout-tmdb.js
```

Edit `generate-layout-tmdb.js` line 272:
```javascript
const graphPath = path.join(PROCESSED_DIR, 'tmdb_graph.json');
```

And line 324:
```javascript
await fs.writeFile(
  path.join(PROCESSED_DIR, 'tmdb_layout.compact.json'),
  JSON.stringify(output)
);
```

### Step 5: Update UI Labels

Edit `src/App.vue`:

**Title** (Line 18):
```vue
<h1>Map of Entertainment</h1>
<p class="subtitle">{{ nodeCount }} movies & shows visualized by recommendations</p>
```

**Search placeholder** (Line 27):
```vue
placeholder="Search movies and TV shows..."
```

**Tooltip** - Add content type badge:
```vue
<div class="tooltip" v-if="hoveredAnime">
  <img v-if="hoveredAnime.img" :src="hoveredAnime.img" class="tooltip-cover" />
  <div class="tooltip-content">
    <span class="content-type-badge">{{ hoveredAnime.type?.toUpperCase() }}</span>
    <h3>{{ hoveredAnime.t }}</h3>
    <!-- rest of tooltip -->
  </div>
</div>
```

Add CSS for badge:
```css
.content-type-badge {
  display: inline-block;
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 600;
  margin-bottom: 8px;
  text-transform: uppercase;
}
```

### Step 6: Update Data Loading

Edit `src/App.vue` line 96:
```javascript
const response = await fetch('/data/processed/tmdb_layout.compact.json');
```

---

## Alternative: IMDb Datasets Approach

If you want to use IMDb's official datasets:

### Download Datasets

```bash
# IMDb provides these files (updated daily):
wget https://datasets.imdbws.com/title.basics.tsv.gz
wget https://datasets.imdbws.com/title.ratings.tsv.gz
wget https://datasets.imdbws.com/title.principals.tsv.gz

gunzip *.gz
```

### Parse TSV Files

Create `scripts/parse-imdb-datasets.js`:

```javascript
const fs = require('fs');
const readline = require('readline');

async function parseIMDb() {
  const movies = [];

  // Read title.basics.tsv
  const fileStream = fs.createReadStream('title.basics.tsv');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineNum = 0;
  for await (const line of rl) {
    if (lineNum === 0) { lineNum++; continue; } // Skip header

    const parts = line.split('\t');
    const [tconst, titleType, primaryTitle, originalTitle, isAdult, startYear, endYear, runtimeMinutes, genres] = parts;

    // Filter: only movies and TV series
    if (titleType !== 'movie' && titleType !== 'tvSeries') continue;

    movies.push({
      id: tconst,
      type: titleType,
      title: primaryTitle,
      originalTitle,
      year: startYear,
      runtime: runtimeMinutes,
      genres: genres.split(',')
    });

    if (movies.length >= 10000) break; // Limit for testing
  }

  fs.writeFileSync('imdb_movies.json', JSON.stringify(movies, null, 2));
  console.log(`Parsed ${movies.length} titles`);
}

parseIMDb();
```

**Problem**: No recommendations in IMDb datasets!

**Solution**: Build similarity from:
- Genre overlap (Jaccard similarity)
- Cast/crew overlap
- User ratings correlation (if you have viewing history)

---

## Package.json Scripts

Add new scripts:

```json
{
  "scripts": {
    "collect:tmdb": "node scripts/collect-data-tmdb.js",
    "compute:tmdb": "node scripts/compute-similarity-tmdb.js",
    "layout:tmdb": "node scripts/generate-layout-tmdb.js",
    "pipeline:tmdb": "npm run collect:tmdb && npm run compute:tmdb && npm run layout:tmdb"
  }
}
```

---

## Complete Migration Steps

### For TMDB:

```bash
# 1. Get API key from themoviedb.org

# 2. Create .env file
echo "TMDB_API_KEY=your_key_here" > .env

# 3. Install dotenv
npm install dotenv

# 4. Create collection script (see Step 2 above)
# Create scripts/collect-data-tmdb.js

# 5. Create similarity script (see Step 3 above)
# Create scripts/compute-similarity-tmdb.js

# 6. Copy layout script
cp scripts/generate-layout-hierarchical.js scripts/generate-layout-tmdb.js
# Edit to use tmdb_graph.json

# 7. Run pipeline
npm run collect:tmdb   # ~15-20 min for 5000 items
npm run compute:tmdb   # ~3 min
npm run layout:tmdb    # ~2 min

# 8. Copy data
cp data/processed/tmdb_layout.compact.json public/data/processed/

# 9. Update UI (see Step 5)
# Edit src/App.vue

# 10. Run
npm run dev
```

---

## Data Structure Comparison

### AniList (Current):
```json
{
  "id": "16498",
  "t": "Shingeki no Kyojin",
  "et": "Attack on Titan",
  "g": ["Action", "Drama"],
  "p": 931904
}
```

### TMDB (New):
```json
{
  "id": "movie-550",
  "t": "Fight Club",
  "ot": "Fight Club",
  "type": "movie",
  "g": ["Drama", "Thriller"],
  "p": 63.115,
  "va": 8.4,
  "vc": 26000
}
```

### Field Mapping:

| AniList | TMDB | Description |
|---------|------|-------------|
| `t` | `t` | Title |
| `et` | `ot` | Original title |
| `g` | `g` | Genres |
| `p` | `p` | Popularity |
| `img` | `img` | Poster URL |
| `desc` | `desc` | Overview |
| - | `type` | 'movie' or 'tv' (new!) |
| - | `va` | Vote average (new!) |
| - | `vc` | Vote count (new!) |

---

## Advanced: Multi-Source Aggregation

Combine multiple sources:

```javascript
// Fetch from both TMDB and Trakt
const tmdbMovies = await fetchTMDB();
const traktRecommendations = await fetchTrakt();

// Merge by matching titles/IDs
const combined = mergeDataSources(tmdbMovies, traktRecommendations);
```

---

## Estimated Costs & Times

### TMDB (Free Tier):

| Items | Requests | Time | Cost |
|-------|----------|------|------|
| 1,000 | ~1,250 | 5 min | Free |
| 5,000 | ~6,250 | 25 min | Free |
| 10,000 | ~12,500 | 50 min | Free |
| 50,000 | ~62,500 | 4 hours | Free |

### IMDb Datasets:

| Items | Download | Processing | Cost |
|-------|----------|------------|------|
| All (~10M) | 5 min | 1-2 hours | Free |

---

## Next Steps

1. **Choose your data source** (TMDB recommended)
2. **Get API credentials**
3. **Create collection script** (use code above)
4. **Test with small dataset** (500 items)
5. **Scale up** to full dataset
6. **Update UI** with new labels
7. **Deploy!**

---

## Resources

- **TMDB API Docs**: https://developers.themoviedb.org/3
- **TMDB Image URLs**: https://developers.themoviedb.org/3/getting-started/images
- **IMDb Datasets**: https://datasets.imdbws.com/
- **OMDb API**: http://www.omdbapi.com/
- **Trakt API**: https://trakt.docs.apiary.io/

---

**Questions?** Open an issue or check the documentation!
