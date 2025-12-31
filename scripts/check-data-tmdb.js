const fs = require('fs');

console.log('🔍 TMDB Data Checker');
console.log('===================\n');

// File paths to check
const files = {
  raw: 'data/raw/tmdb_data.json',
  graph: 'data/processed/graph.json',
  communities: 'data/processed/communities.json',
  layout: 'data/processed/layout.compact.json',
  public: 'public/data/processed/layout.compact.json'
};

let allPassed = true;

// Check each file
Object.entries(files).forEach(([name, path]) => {
  const label = `${name.charAt(0).toUpperCase() + name.slice(1)} File`;
  process.stdout.write(`${label.padEnd(20)} `);

  if (!fs.existsSync(path)) {
    console.log('❌ Missing');
    allPassed = false;
    return;
  }

  try {
    const data = JSON.parse(fs.readFileSync(path, 'utf8'));
    const size = (fs.statSync(path).size / 1024 / 1024).toFixed(2);
    console.log(`✅ ${size} MB`);

    // Detailed validation for each file type
    if (name === 'raw') {
      console.log(`   - ${data.length} items total`);
      const movies = data.filter(item => item.type === 'movie').length;
      const tvShows = data.filter(item => item.type === 'tv').length;
      console.log(`   - ${movies} movies, ${tvShows} TV shows`);

      // Check required fields
      const sampleItem = data[0];
      const requiredFields = ['id', 'tmdb_id', 'type', 'title', 'genres', 'popularity', 'recommendations'];
      const missingFields = requiredFields.filter(field => !(field in sampleItem));

      if (missingFields.length > 0) {
        console.log(`   ⚠️  Missing fields in sample: ${missingFields.join(', ')}`);
        allPassed = false;
      }

      // Check recommendations
      if (sampleItem.recommendations) {
        console.log(`   - Sample has ${sampleItem.recommendations.length} recommendations`);
      }
    }

    if (name === 'graph') {
      console.log(`   - ${data.nodes.length} nodes`);
      console.log(`   - ${data.edges.length} edges`);

      // Check node structure
      const sampleNode = data.nodes[0];
      if (!sampleNode.id || !sampleNode.title || !sampleNode.community !== undefined) {
        console.log('   ⚠️  Node structure issue detected');
        allPassed = false;
      }

      // Count content types
      const movies = data.nodes.filter(n => n.id.startsWith('movie_')).length;
      const tvShows = data.nodes.filter(n => n.id.startsWith('tv_')).length;
      console.log(`   - ${movies} movies, ${tvShows} TV shows`);
    }

    if (name === 'communities') {
      const communityCount = Object.keys(data).length;
      console.log(`   - ${communityCount} communities detected`);

      // Find largest community
      const largest = Object.entries(data)
        .sort((a, b) => b[1].size - a[1].size)[0];

      if (largest) {
        console.log(`   - Largest: Community ${largest[0]} (${largest[1].size} items)`);
        if (largest[1].topGenres && largest[1].topGenres[0]) {
          console.log(`   - Top genre: ${largest[1].topGenres[0].genre}`);
        }
      }
    }

    if (name === 'layout' || name === 'public') {
      console.log(`   - ${data.nodes.length} positioned nodes`);
      console.log(`   - ${data.edges ? data.edges.length : 0} edges`);
      console.log(`   - World size: ${data.bounds.width}×${data.bounds.height}`);

      // Check if nodes have positions
      const sampleNode = data.nodes[0];
      if (typeof sampleNode.x !== 'number' || typeof sampleNode.y !== 'number') {
        console.log('   ⚠️  Position data missing or invalid');
        allPassed = false;
      }

      // Check if nodes have required compact fields
      const requiredFields = ['id', 't', 'g', 'p', 'c', 'h', 'x', 'y'];
      const missingFields = requiredFields.filter(field => !(field in sampleNode));

      if (missingFields.length > 0) {
        console.log(`   ⚠️  Missing fields: ${missingFields.join(', ')}`);
        allPassed = false;
      }

      // Count content types
      const movies = data.nodes.filter(n => n.id.toString().startsWith('movie_')).length;
      const tvShows = data.nodes.filter(n => n.id.toString().startsWith('tv_')).length;
      const other = data.nodes.length - movies - tvShows;
      console.log(`   - ${movies} movies, ${tvShows} TV shows${other > 0 ? `, ${other} other` : ''}`);
    }

  } catch (error) {
    console.log(`❌ Invalid JSON: ${error.message}`);
    allPassed = false;
  }

  console.log('');
});

// Final summary
console.log('===================');
if (allPassed) {
  console.log('✅ All checks passed!');
  console.log('\nYou can now run:');
  console.log('  npm run dev');
} else {
  console.log('❌ Some checks failed');
  console.log('\nTo fix missing files, run:');
  console.log('  npm run collect:tmdb  # Collect TMDB data');
  console.log('  npm run compute:tmdb  # Compute similarity graph');
  console.log('  npm run layout:tmdb   # Generate layout');
  console.log('  npm run copy:tmdb     # Copy to public folder');
  console.log('\nOr run all at once:');
  console.log('  npm run pipeline:tmdb');
}

process.exit(allPassed ? 0 : 1);
