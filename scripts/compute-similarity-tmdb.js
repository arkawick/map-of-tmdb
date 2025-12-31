const fs = require('fs');
const { UndirectedGraph } = require('graphology');
const louvain = require('graphology-communities-louvain');

// File paths
const INPUT_FILE = 'data/raw/tmdb_data.json';
const OUTPUT_GRAPH = 'data/processed/graph.json';
const OUTPUT_COMMUNITIES = 'data/processed/communities.json';

// Configuration
const MIN_RATING = 0; // Minimum rating to include recommendation (0-100)

console.log('🎬 TMDB Similarity Computation');
console.log('==============================\n');

// Load data
console.log('📂 Loading TMDB data...');
const rawData = JSON.parse(fs.readFileSync(INPUT_FILE, 'utf8'));
console.log(`✅ Loaded ${rawData.length} items (movies + TV shows)\n`);

// Create graph
console.log('🔗 Building recommendation graph...');
const graph = new UndirectedGraph();

// Add all items as nodes (skip duplicates)
let skipped = 0;
rawData.forEach(item => {
  if (graph.hasNode(item.id)) {
    skipped++;
    return;
  }

  graph.addNode(item.id, {
    tmdb_id: item.tmdb_id,
    type: item.type,
    title: item.title,
    originalTitle: item.original_title,
    genres: item.genres,
    popularity: item.popularity,
    voteAverage: item.vote_average,
    voteCount: item.vote_count,
    releaseDate: item.release_date || item.first_air_date,
    coverImage: item.poster_path,
    description: item.overview,
    runtime: item.runtime || item.number_of_episodes,
    metadata: item.type === 'movie' ? {
      runtime: item.runtime
    } : {
      seasons: item.number_of_seasons,
      episodes: item.number_of_episodes
    }
  });
});

console.log(`✅ Added ${graph.order} nodes`);
if (skipped > 0) {
  console.log(`⏭️  Skipped ${skipped} duplicate items`);
}

// Add edges based on recommendations
let edgesAdded = 0;
let edgesSkipped = 0;

rawData.forEach(item => {
  if (!item.recommendations) return;

  item.recommendations.forEach(rec => {
    // Skip if rating is too low
    if (rec.rating < MIN_RATING) {
      edgesSkipped++;
      return;
    }

    // Only add edge if target node exists
    if (graph.hasNode(rec.id)) {
      try {
        if (!graph.hasEdge(item.id, rec.id)) {
          graph.addEdge(item.id, rec.id, {
            weight: rec.rating / 100 // Normalize to 0-1
          });
          edgesAdded++;
        }
      } catch (error) {
        // Edge might already exist (bidirectional)
      }
    }
  });
});

console.log(`✅ Added ${edgesAdded} edges`);
console.log(`⏭️  Skipped ${edgesSkipped} edges (rating < ${MIN_RATING})\n`);

// Detect communities using Louvain algorithm
console.log('🔍 Detecting communities (Louvain algorithm)...');
const communities = louvain(graph, {
  resolution: 1.0,
  randomWalk: true
});

// Assign communities to nodes
graph.forEachNode((node, attributes) => {
  graph.setNodeAttribute(node, 'community', communities[node]);
});

// Count communities
const uniqueCommunities = new Set(Object.values(communities));
console.log(`✅ Detected ${uniqueCommunities.size} communities\n`);

// Calculate community statistics
console.log('📊 Community Statistics:');
const communityStats = {};
graph.forEachNode((node, attributes) => {
  const comm = attributes.community;
  if (!communityStats[comm]) {
    communityStats[comm] = {
      size: 0,
      movies: 0,
      tvShows: 0,
      genres: {},
      avgPopularity: 0,
      totalPopularity: 0
    };
  }

  const stats = communityStats[comm];
  stats.size++;
  if (attributes.type === 'movie') stats.movies++;
  if (attributes.type === 'tv') stats.tvShows++;

  attributes.genres.forEach(genre => {
    stats.genres[genre] = (stats.genres[genre] || 0) + 1;
  });

  stats.totalPopularity += attributes.popularity;
});

// Calculate averages and find top genres
Object.keys(communityStats).forEach(comm => {
  const stats = communityStats[comm];
  stats.avgPopularity = stats.totalPopularity / stats.size;

  // Find top 3 genres
  const sortedGenres = Object.entries(stats.genres)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([genre, count]) => ({ genre, count, percentage: Math.round(count / stats.size * 100) }));

  stats.topGenres = sortedGenres;
  delete stats.genres; // Remove full genre map
  delete stats.totalPopularity; // Remove temporary field
});

// Show top 5 largest communities
const sortedCommunities = Object.entries(communityStats)
  .sort((a, b) => b[1].size - a[1].size)
  .slice(0, 5);

console.log('\nTop 5 Communities:');
sortedCommunities.forEach(([id, stats], index) => {
  console.log(`\n${index + 1}. Community ${id} (${stats.size} items)`);
  console.log(`   Movies: ${stats.movies}, TV Shows: ${stats.tvShows}`);
  console.log(`   Avg Popularity: ${stats.avgPopularity.toFixed(1)}`);
  console.log(`   Top Genres: ${stats.topGenres.map(g => `${g.genre} (${g.percentage}%)`).join(', ')}`);
});

// Save graph
console.log('\n\n💾 Saving processed data...');

// Ensure output directory exists
const dir = OUTPUT_GRAPH.split('/').slice(0, -1).join('/');
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

// Export graph as JSON
const exportedGraph = {
  nodes: [],
  edges: []
};

graph.forEachNode((node, attributes) => {
  exportedGraph.nodes.push({
    id: node,
    ...attributes
  });
});

graph.forEachEdge((edge, attributes, source, target) => {
  exportedGraph.edges.push({
    source,
    target,
    weight: attributes.weight
  });
});

fs.writeFileSync(OUTPUT_GRAPH, JSON.stringify(exportedGraph, null, 2));
fs.writeFileSync(OUTPUT_COMMUNITIES, JSON.stringify(communityStats, null, 2));

console.log(`✅ Graph saved to: ${OUTPUT_GRAPH}`);
console.log(`✅ Community stats saved to: ${OUTPUT_COMMUNITIES}`);
console.log(`   File sizes: ${(fs.statSync(OUTPUT_GRAPH).size / 1024 / 1024).toFixed(2)} MB (graph), ${(fs.statSync(OUTPUT_COMMUNITIES).size / 1024).toFixed(2)} KB (communities)`);

console.log('\n\n✅ Computation Complete!');
console.log('======================');
console.log(`Nodes: ${graph.order}`);
console.log(`Edges: ${graph.size}`);
console.log(`Communities: ${uniqueCommunities.size}`);
console.log(`Avg degree: ${(graph.size * 2 / graph.order).toFixed(2)}`);
