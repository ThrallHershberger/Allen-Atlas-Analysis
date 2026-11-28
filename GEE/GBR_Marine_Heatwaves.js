
/*
MB5370 - Module 05
Workshop 4 - Allen Coral Atlas

Aim: Calculate and compare coral/algae habitat
area within snorkelling distance of marine
research stations.
*/

// =====================================
// 1. GLOBAL VARIABLES
// =====================================

// Set your approved snorkelling distance
var bufferDistance = 800; // metres - example only

// =====================================
// 2. RESEARCH STATION LOCATIONS
// =====================================
// Heron Island
var heron = ee.Feature(
  ee.Geometry.Point([151.91400746, -23.44100605]),
  {Station: 'Heron Island'}
);

// Hamilton Island
var hamilton = ee.Feature(
  ee.Geometry.Point([148.95757924, -20.34639327]),
  {Station: 'Hamilton Island'}
);

// Lizard Island
var lizard = ee.Feature(
  ee.Geometry.Point([145.44647541, -14.66767257]),
  {Station: 'Lizard Island'}
);

// Daydream Island
var daydream = ee.Feature(
  ee.Geometry.Point([148.81555647, -20.25161732]),
  {Station: 'Daydream Island'}
);

// Orpheus Island
var orpheus = ee.Feature(
  ee.Geometry.Point([146.49992691, -18.63411616]),
  {Station: 'Orpheus Island'}
);


 // =====================================
 // ADDITIONAL FIVE STATIONS / ISLANDS
 // =====================================

 // 6. One Tree Island
 var oneTree = ee.Feature(
   ee.Geometry.Point([152.09257, -23.48768]),
   {Station: 'One Tree Island'}
 );

 // 7. Low Isles
 var lowIsles = ee.Feature(
   ee.Geometry.Point([145.57260, -16.38648]),
   {Station: 'Low Isles'}
 );

 // 8. Green Island
 var greenIsland = ee.Feature(
   ee.Geometry.Point([145.97668, -16.77287]),
   {Station: 'Green Island'}
 );

 // 9. Fitzroy Island
 var fitzroy = ee.Feature(
   ee.Geometry.Point([145.99608, -16.92307]),
   {Station: 'Fitzroy Island'}
 );

 // 10. Hayman Island
 var hayman = ee.Feature(
   ee.Geometry.Point([148.90165, -20.05967]),
   {Station: 'Hayman Island'}
 );

// Combine research stations

var field_stations = ee.FeatureCollection([
  heron,
  hamilton,
  lizard,
  daydream,
  orpheus,
  oneTree,
  lowIsles,
  greenIsland,
  fitzroy,
  hayman
]);

print('All research locations:', field_stations);
print('Total number of locations:', field_stations.size());

Map.addLayer(
  field_stations,
  {color: 'red'},
  'All 10 Locations'
);

Map.centerObject(field_stations, 5);

// =====================================
// 3. VECTOR OPERATIONS
// =====================================
var aca = ee.Image(
  'ACA/reef_habitat/v2_0'
);

// Check the dataset
print('Allen Coral Atlas:', aca);
print('ACA bands:', aca.bandNames());

Map.centerObject(lizard, 12);

Map.addLayer(
  aca.select('benthic'),
  {min: 0, max: 10},
  'Original Benthic Habitat'
);

// ======================================
// 4. SELECT CORAL/ALGAE
// ======================================


var benthic = aca.select('benthic');

// Select coral/algae habitat
var coral = benthic.eq(13);

// Mask all non-coral/algae pixels
coral = coral.selfMask();

// Display coral/algae habitat
Map.addLayer(
  coral,
  {
    min: 1,
    max: 1,
    palette: ['FF00FF']
  },
  'Coral/Algae Habitat'
);

// Zoom to Lizard Island
Map.centerObject(lizard, 12);

// Print results
print('Coral/algae image:', coral);


var coralCount = coral.reduceRegion({
  reducer: ee.Reducer.count(),
  geometry: lizard.geometry().buffer(5000),
  scale: 5,
  maxPixels: 1e8
});

print('Number of coral/algae pixels:', coralCount);

// =====================================
// 4. ALLEN CORAL ATLAS OPERATIONS
// =====================================

// ======================================
// 5. BUFFER RESEARCH STATIONS
// ======================================

var bufferer = function(feature) {
  return feature.buffer(800);
};

var bufferedStations = field_stations.map(bufferer);

Map.addLayer(
  bufferedStations,
  {color: 'yellow'},
  '800m Research Station Buffers'
);

print('Buffered stations:', bufferedStations);

// =====================================
// 5. AREA CALCULATIONS
// =====================================
 // Calculate area of coral pixels in square metres
 var coral_area_image = coral.multiply(
   ee.Image.pixelArea()
 );

 // Calculate coral area within each 800m buffer
 var coral_area = coral_area_image.reduceRegions({
   collection: bufferedStations,
   reducer: ee.Reducer.sum(),
   scale: 5
 });

 // Display results
 print('Coral area results:', coral_area);
 
 
 // =====================================
 // 6. CONVERT AREA TO HECTARES
 // =====================================

 var coral_hectares = coral_area.map(function(feature) {

   var area = feature.get('sum');

   var hectares = ee.Algorithms.If(
     ee.Algorithms.IsEqual(area, null),
     null,
     ee.Number(area).divide(10000)
   );

   return feature.set('coral_ha', hectares);
 });

 print('Coral area in hectares:', coral_hectares);


 // =====================================
 // 7. RANK RESEARCH STATIONS
 // =====================================

 var rankedStations = coral_hectares.sort('sum', false);

 print('Stations ranked by coral area:',
       rankedStations);

 print('Station with highest coral area:',
       rankedStations.first());


var finalTable = rankedStations.map(function(feature) {
  return ee.Feature(null, {
    Station: feature.get('Station'),
    Coral_m2: feature.get('sum'),
    Coral_ha: feature.get('coral_ha')
  });
});

print('Final 10-station results:', finalTable);

var chart = ui.Chart.feature.byFeature({
  features: rankedStations,
  xProperty: 'Station',
  yProperties: ['coral_ha']
})
.setChartType('ColumnChart')
.setOptions({
  title: 'Coral/Algae Habitat Within 800 m',
  hAxis: {
    title: 'Research Location',
    slantedText: true,
    slantedTextAngle: 45
  },
  vAxis: {title: 'Area (ha)'},
  legend: {position: 'none'}
});

print(chart);

// =====================================
// 6. EXPORTS AND RESULTS
// =====================================

Export.table.toDrive({
  collection: rankedStations,
  description: 'Workshop4_Final_10_Stations',
  fileNamePrefix: 'Coral_Area_10_Stations',
  fileFormat: 'CSV',
  selectors: ['Station', 'sum', 'coral_ha']
});
