require('dotenv').config();
const axios = require('axios');
const fs = require('fs');

// Configuration from environment variables
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const MAX_MOVIES = parseInt(process.env.MAX_MOVIES) || 2500;
const MAX_TV_SHOWS = parseInt(process.env.MAX_TV_SHOWS) || 2500;
const DELAY_MS = parseInt(process.env.DELAY_MS) || 250;

// TMDB API Base URL
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

// Output file
const OUTPUT_FILE = 'data/raw/tmdb_data.json';

// Ensure API key is set
if (!TMDB_API_KEY || TMDB_API_KEY === 'your_api_key_here') {
  console.error('ERROR: Please set your TMDB_API_KEY in .env file');
  console.error('Get your free API key from: https://www.themoviedb.org/settings/api');
  process.exit(1);
}

// Helper: Sleep function
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper: Fetch with retry
async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await axios.get(url, {
        params: { api_key: TMDB_API_KEY }
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 429) {
        console.log('Rate limited, waiting 2 seconds...');
        await sleep(2000);
      } else if (i === retries - 1) {
        throw error;
      }
      await sleep(500);
    }
  }
}

// Fetch popular movies
async function fetchMovies() {
  console.log(`\n📽️  Fetching ${MAX_MOVIES} popular movies...`);
  const movies = [];
  const itemsPerPage = 20; // TMDB limit
  const totalPages = Math.ceil(MAX_MOVIES / itemsPerPage);

  for (let page = 1; page <= totalPages && movies.length < MAX_MOVIES; page++) {
    try {
      const data = await fetchWithRetry(`${TMDB_BASE_URL}/movie/popular?page=${page}`);

      for (const movie of data.results) {
        if (movies.length >= MAX_MOVIES) break;

        // Get detailed info including recommendations
        const details = await fetchWithRetry(`${TMDB_BASE_URL}/movie/${movie.id}`);
        const recommendations = await fetchWithRetry(`${TMDB_BASE_URL}/movie/${movie.id}/recommendations`);

        movies.push({
          id: `movie_${movie.id}`,
          tmdb_id: movie.id,
          type: 'movie',
          title: movie.title,
          original_title: movie.original_title,
          overview: movie.overview,
          poster_path: movie.poster_path ? `${TMDB_IMAGE_BASE}${movie.poster_path}` : null,
          backdrop_path: movie.backdrop_path ? `${TMDB_IMAGE_BASE}${movie.backdrop_path}` : null,
          genres: details.genres?.map(g => g.name) || [],
          popularity: movie.popularity,
          vote_average: movie.vote_average,
          vote_count: movie.vote_count,
          release_date: movie.release_date,
          runtime: details.runtime,
          recommendations: recommendations.results.slice(0, 25).map(rec => ({
            id: `movie_${rec.id}`,
            tmdb_id: rec.id,
            type: 'movie',
            title: rec.title,
            rating: rec.vote_average * 10 // Scale to 0-100 like AniList
          }))
        });

        process.stdout.write(`\rMovies: ${movies.length}/${MAX_MOVIES}`);
        await sleep(DELAY_MS);
      }
    } catch (error) {
      console.error(`\nError fetching movie page ${page}:`, error.message);
    }
  }

  console.log(`\n✅ Fetched ${movies.length} movies`);
  return movies;
}

// Fetch popular TV shows
async function fetchTVShows() {
  console.log(`\n📺 Fetching ${MAX_TV_SHOWS} popular TV shows...`);
  const shows = [];
  const itemsPerPage = 20; // TMDB limit
  const totalPages = Math.ceil(MAX_TV_SHOWS / itemsPerPage);

  for (let page = 1; page <= totalPages && shows.length < MAX_TV_SHOWS; page++) {
    try {
      const data = await fetchWithRetry(`${TMDB_BASE_URL}/tv/popular?page=${page}`);

      for (const show of data.results) {
        if (shows.length >= MAX_TV_SHOWS) break;

        // Get detailed info including recommendations
        const details = await fetchWithRetry(`${TMDB_BASE_URL}/tv/${show.id}`);
        const recommendations = await fetchWithRetry(`${TMDB_BASE_URL}/tv/${show.id}/recommendations`);

        shows.push({
          id: `tv_${show.id}`,
          tmdb_id: show.id,
          type: 'tv',
          title: show.name,
          original_title: show.original_name,
          overview: show.overview,
          poster_path: show.poster_path ? `${TMDB_IMAGE_BASE}${show.poster_path}` : null,
          backdrop_path: show.backdrop_path ? `${TMDB_IMAGE_BASE}${show.backdrop_path}` : null,
          genres: details.genres?.map(g => g.name) || [],
          popularity: show.popularity,
          vote_average: show.vote_average,
          vote_count: show.vote_count,
          first_air_date: show.first_air_date,
          number_of_seasons: details.number_of_seasons,
          number_of_episodes: details.number_of_episodes,
          recommendations: recommendations.results.slice(0, 25).map(rec => ({
            id: `tv_${rec.id}`,
            tmdb_id: rec.id,
            type: 'tv',
            title: rec.name,
            rating: rec.vote_average * 10 // Scale to 0-100
          }))
        });

        process.stdout.write(`\rTV Shows: ${shows.length}/${MAX_TV_SHOWS}`);
        await sleep(DELAY_MS);
      }
    } catch (error) {
      console.error(`\nError fetching TV show page ${page}:`, error.message);
    }
  }

  console.log(`\n✅ Fetched ${shows.length} TV shows`);
  return shows;
}

// Main execution
async function main() {
  console.log('🎬 TMDB Data Collection Started');
  console.log('================================');
  console.log(`Target: ${MAX_MOVIES} movies + ${MAX_TV_SHOWS} TV shows`);
  console.log(`Delay: ${DELAY_MS}ms between requests`);

  const startTime = Date.now();

  try {
    // Fetch both movies and TV shows
    const movies = await fetchMovies();
    const tvShows = await fetchTVShows();

    // Combine all data
    const allContent = [...movies, ...tvShows];

    // Ensure output directory exists
    const dir = OUTPUT_FILE.split('/').slice(0, -1).join('/');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Save to file
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(allContent, null, 2));

    const duration = ((Date.now() - startTime) / 1000 / 60).toFixed(2);

    console.log('\n\n✅ Collection Complete!');
    console.log('======================');
    console.log(`Total items: ${allContent.length}`);
    console.log(`Movies: ${movies.length}`);
    console.log(`TV Shows: ${tvShows.length}`);
    console.log(`Time taken: ${duration} minutes`);
    console.log(`Saved to: ${OUTPUT_FILE}`);
    console.log(`File size: ${(fs.statSync(OUTPUT_FILE).size / 1024 / 1024).toFixed(2)} MB`);

  } catch (error) {
    console.error('\n❌ Error during collection:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { fetchMovies, fetchTVShows };
