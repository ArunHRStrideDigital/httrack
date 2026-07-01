// Initialize map
const map = L.map("map", {
  zoomControl: false,
  scrollWheelZoom: true,
  doubleClickZoom: false,
  dragging: true,
  zoomSnap: 1,
}).setView([10.8505, 76.2711], 7.0);

// Add tile layer (Base map)
// L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
//     attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
//     maxZoom: 19
// }).addTo(map);


// map.on("zoomend", () => {
//   let zoom = map.getZoom();
//   console.log("Zoom:", zoom);
//   if (zoom < 10) {
//     map.setZoom(10);
//   }
// });

map.on("zoomstart", (e) => {
  if (map.getZoom() <= 5 && e.target._zoom < 5) {
    e.target.setZoom(5);
  }
});

let districtLayer, talukLayer, markerLayer, villageLayer;
let selected_district = '';

let districtData, talukData, villageData;


let districtCategoryCounts = {}; 

fetch(url_district_catgory_count)
    .then(response => response.json())
    .then(data => {
        districtCategoryCounts = {};
        data.forEach(item => {
            let districtKey = item.district_name.trim(); 
            /*districtCategoryCounts[districtKey] = {
                mcf_count: item.mcf_count || 0,
                mini_mcf_count: item.mini_mcf_count || 0,
                rrf_count: item.rrf_count || 0
            };*/
            
            districtCategoryCounts[districtKey] = {};  
            Object.keys(item).forEach(key => {
                if (key !== "district_name") {  
                    districtCategoryCounts[districtKey][key] = item[key] || 0;
                }
            });
        });

        fetch("/public/js/mapjs/KeralaDistrict.json")
              .then((response) => response.json())
              .then((data) => {
                districtData = data;
                loadDistricts(districtData);
           })
            .catch(error => console.error('Error loading district geoJSON:', error));
    })
    .catch(error => console.error('Error fetching district counts:', error));



// fetch("/public/js/mapjs/KeralaDistrict.json")
//   .then((response) => response.json())
//   .then((data) => {
//     districtData = data;
//     loadDistricts(districtData);
//   });

fetch("/public/js/mapjs/taluk.json")
  .then((response) => response.json())
  .then((data) => {
    talukData = data;
  });

// fetch("/public/js/mapjs/village.json")
//   .then((response) => response.json())
//   .then((data) => {
//     villageData = data;
//   });

// Define style for districts
function districtStyle(feature) {
  return {
    color: feature.properties.color || "#ff0000",
    weight: 2,
    opacity: 0.7,
    fillColor: feature.properties.color || "#ff0000",
    fillOpacity: 1,
  };
}

// Function to calculate centroid of a polygon
function getCentroid(coordinates) {
  let totalX = 0,
    totalY = 0,
    totalPoints = 0;
  coordinates[0].forEach((coord) => {
    totalX += coord[0];
    totalY += coord[1];
    totalPoints++;
  });
  return [totalY / totalPoints, totalX / totalPoints]; // [Lat, Lng]
}





// Load Districts on Map
function loadDistricts(data) {
 /*if (districtLayer) map.removeLayer(districtLayer);

  districtLayer = L.geoJSON(data, {
    style: districtStyle,
    onEachFeature: function (feature, layer) {
      let districtName = feature.properties.DISTRICT;
      let additionalInfo = feature.properties.censuscode;

      // Bind Tooltip & Popup
    //   layer.bindTooltip(districtName, { permanent: true, direction: "center", className: "district-tooltip" });
      // layer.bindPopup(`<h3>${districtName}</h3><p>${additionalInfo}</p>`);
      
    const centroid = turf.centroid(feature).geometry.coordinates;
    const latLng = L.latLng(centroid[1], centroid[0]); 
      
      L.marker(latLng, {
                icon: L.divIcon({
                    className: 'district-label',
                    html: `<span>${districtName}</span>`,
                    iconSize: [0, 0] // Prevents default marker size
                })
            }).addTo(map);
      

      // Click Event to Zoom & Filter
      layer.on("click", function () {
        filterDistrict(districtName);
      });
    },
  }).addTo(map); */
  
  if (districtLayer) map.removeLayer(districtLayer);

    districtLayer = L.geoJSON(data, {
        style: districtStyle,
        onEachFeature: function (feature, layer) {
            let districtName = feature.properties.DISTRICT;
            
            const centroid = turf.centroid(feature).geometry.coordinates;
            const latLng = L.latLng(centroid[1], centroid[0]); 

             let counts = districtCategoryCounts[districtName];
           
            
            L.marker(latLng, {
                icon: L.divIcon({
                    className: 'district-label',
                    html: `<span>${districtName}</span>`,
                    iconSize: [0, 0] 
                })
            }).addTo(map);

            layer.on("mouseover", function (e) {
                let counts = districtCategoryCounts[districtName] || { mcf_count: 0, mini_mcf_count: 0, rrf_count: 0 };

                // let popupContent = `
                //     <h6 style="font-family: Poppins, sans-serif; font-size:12px;">${districtName}</h6>
                //     <p style="font-family: Poppins, sans-serif; font-size:10px;">MCF Count: ${counts.mcf_count}</p>
                //     <p style="font-family: Poppins, sans-serif; font-size:10px;">MiniMCF Count: ${counts.mini_mcf_count}</p>
                //     <p style="font-family: Poppins, sans-serif; font-size:10px;">RRF Count: ${counts.rrf_count}</p>
                // `;
                
                let popupContent = `<h6 style="font-family: Poppins, sans-serif; font-size:12px;">${districtName}</h6>`;
                Object.entries(counts).forEach(([key, value]) => {
                    let label = key.replace(/_/g, ' ').toUpperCase(); 
                    popupContent += `<p style="font-family: Poppins, sans-serif; font-size:10px;">${label}: ${value}</p>`;
                });

                layer.bindPopup(popupContent).openPopup(e.latlng);
            });

            layer.on("mouseout", function () {
                layer.closePopup();
            });

            // Click Event to Zoom & Filter
            layer.on("click", function () {
                filterDistrict(districtName);
            });
        },
    }).addTo(map);
 
}

// Filter & Load Only Selected District
function filterDistrict(districtName) {
    $('#filter-container').show();
    
  let selectedDistrict = {
    ...districtData,
    features: districtData.features.filter((d) => d.properties.DISTRICT === districtName),
  };

  let centroid = getCentroid(selectedDistrict.features[0].geometry.coordinates);
  map.setView(centroid, 10); // Zoom to district

  // Reload only selected district
  loadDistricts(selectedDistrict);
 

  // Load Taluks of Selected District
  let filteredTaluks = {
    ...talukData,
    features: talukData.features.filter((t) => t.properties.DISTRICT === districtName),
  };
  loadTaluks(filteredTaluks);

  // Load markers for the selected district
  loadMarkers(districtName);
  selected_district = districtName;
}

function filterVillage(talukName) {
  let selectedThaluk = {
    ...villageData,
    features: villageData.features.filter((d) => d.properties.SUB_DIST === talukName),
  };

  let centroid = getCentroid(selectedThaluk.features[0].geometry.coordinates);
  console.log(centroid);
  map.setView(centroid, 12);

  // Reload only selected district
  loadVillage(selectedThaluk);
}

// Style for Taluk Layers
function talukStyle(props) {
  return {
    color: "#007bff",
    //weight: 1,
    opacity: 0.8,
    fillColor: props.properties?.color ? props.properties?.color : "#000000",
    fillOpacity: 0.6,
  };
}

// Load Taluks on Map
function loadTaluks(data) {
      map.closePopup();
    if (districtLayer) {
        districtLayer.eachLayer(function (layer) {
            if (layer.closePopup) {
                layer.closePopup();
            }
        });
    }
    
   setTimeout(() => {
        if (talukLayer) {
            map.removeLayer(talukLayer);
        }
        talukLayer = L.geoJSON(data, {
            style: talukStyle,
            onEachFeature: function (feature, layer) {
                let talukName = feature.properties.TALUK;

                // Calculate centroid
                const centroid = turf.centroid(feature).geometry.coordinates;
                const latLng = L.latLng(centroid[1], centroid[0]);

                // Add marker at centroid with label
                L.marker(latLng, {
                    icon: L.divIcon({
                        className: 'taluk-label',
                        html: `<p style="font-family: Poppins, sans-serif; font-size:15px;>${talukName}</p>`,
                        iconSize: [0, 0] 
                    })
                }).addTo(map);
            },
        }).addTo(map);
    }, 100);
}

function loadVillage(data) {
  if (talukLayer) map.removeLayer(talukLayer);
  if (districtLayer) map.removeLayer(districtLayer);

  villageLayer = L.geoJSON(data, {
    style: {
      color: "#28a745",
      weight: 1,
      fillOpacity: 0.6,
    },
    onEachFeature: function (feature, layer) {
      let villageName = feature.properties.NAME;
      let additionalInfo = feature.properties.orig_ogc_f;

      layer.bindTooltip(villageName, { permanent: true, direction: "center", className: "district-tooltip" });
      layer.bindPopup(`<div class='village-popup'><h3>${villageName}</h3></div>`);

      layer.on("click", function () {
        handleVillageClick(feature);
      });
    },
  }).addTo(map);
}

function handleVillageClick(data) {
  const coordinates = findMinMaxCoordinates(data.geometry.coordinates[0]);
  console.log(data.properties);
  console.log(coordinates);
}

// Custom Marker Icon
// const customIcon = L.icon({
//   iconUrl: "/public/map/icons/stp_proposed.svg",
//   iconSize: [10, 10],
//   iconAnchor: [16, 32],
//   popupAnchor: [0, -32],
// });



/*const markerPositions = {
  Thiruvananthapuram: [
    { lat: 74.98930356, lng: 12.59154702, name: "Location A" },
    { lat: 8.5, lng: 76.9, name: "Location B" },
  ],
  Ernakulam: [
    { lat: 9.9816, lng: 76.2999, name: "Location C" },
    { lat: 9.995, lng: 76.32, name: "Location D" },
  ],
  Kozhikode: [
    { lat: 11.2588, lng: 75.7804, name: "Location E" },
    { lat: 11.25, lng: 75.77, name: "Location F" },
  ],
}; */

// Function to load markers
/*function loadMarkers(districtName) {
 /* if (markerLayer) map.removeLayer(markerLayer);

  if (!markerPositions[districtName]) return;

  markerLayer = L.layerGroup();

  markerPositions[districtName].forEach((marker) => {
    L.marker([marker.lat, marker.lng], { icon: customIcon }).bindPopup(`<p>${marker.name}</p>`).addTo(markerLayer);
  });

  markerLayer.addTo(map); */
  
  
 /* if (!districtName) return; 
  if (window.markerLayer) {
    map.removeLayer(window.markerLayer);
  }
  
  
 window.markerLayer = L.layerGroup();

    fetch(urlKeralaDistrict)
        .then(response => response.json())
        .then(markerPositions => {
          if (!markerPositions[districtName]) {
            console.warn(`No marker data found for district: ${districtName}`);
            return;
          }
    
          // Loop through the selected district's markers
          markerPositions[districtName].forEach(location => {
            const marker = L.marker([location.lat, location.lng], { icon: customIcon })
              .bindPopup(`<b>${districtName}</b><br>${location.name}`);
    
            window.markerLayer.addLayer(marker);
          });
    
          window.markerLayer.addTo(map);
        })
        .catch(error => console.error("Error fetching district markers:", error));
  
  
} */

/*const customIcons = {
  mcf: L.icon({ iconUrl: '/public/map/icons/stp_proposed.svg', iconSize: [7, 7] }),
  minimcf: L.icon({ iconUrl: '/public/map/icons/stp_underconstruction.svg', iconSize: [7, 7] }),
  rrf: L.icon({ iconUrl: '/public/map/icons/stp_existing.svg', iconSize: [7, 7] }),
 
};*/


let customIcons = {}; 

fetch(url_get_map_facility_types) 
    .then(response => response.json())
    .then(data => {
        customIcons = {}; 

        data.forEach(item => {
            let key = item.type_name.toLowerCase().replace(/\s+/g, ''); 
            customIcons[key] = L.icon({
                iconUrl: `/public/map/icons/${item.type_img}`,
                iconSize: [7, 7]
            });
        });

       // console.log(customIcons); 
    })
    .catch(error => console.error('Error loading facility types:', error));


let allMarkersData = {}; 

function fetchMarkersData() {
  fetch(urlKeralaDistrict)
    .then(response => response.json())
    .then(data => {
      allMarkersData = data; 
    })
    .catch(error => console.error("Error fetching district markers:", error));
}

function loadMarkers(districtName) {
  if (!districtName) return;
  
  
    map.closePopup();
    if (districtLayer) {
        districtLayer.eachLayer(function (layer) {
            if (layer.closePopup) {
                layer.closePopup();
            }
        });
    }

  if (Object.keys(allMarkersData).length === 0) {
    setTimeout(() => loadMarkers(districtName), 500); // Retry after 500ms
    return;
  }

  if (window.markerLayer) {
    map.removeLayer(window.markerLayer);
  }

  window.markerLayer = L.layerGroup();

  if (!allMarkersData[districtName]) {
    console.warn(`No marker data found for district: ${districtName}`);
    return;
  }

  allMarkersData[districtName].forEach(location => {
    const facilityType = location.type ? location.type.toLowerCase().replace(/\s+/g, '') : "mcf";
    const icon = customIcons[facilityType] || customIcons.mcf; // Use default if missing
    //console.log("Facility Type:", location.type);
    // console.log(`Adding marker: ${location.type.toUpperCase()}`);

    const marker = L.marker([location.lat, location.lng], { icon: icon })
      .bindPopup(`<b>${location.type.toUpperCase()}</b><br>${location.name}<br>Type: ${location.code}<br>Status: ${location.status}`);

    window.markerLayer.addLayer(marker);
  });

  window.markerLayer.addTo(map);
}

// Fetch marker data initially
fetchMarkersData();


function filterMarkers(category, button) {
    if (!window.markerLayer) return; // Ensure markerLayer exists

    window.markerLayer.clearLayers();
    
    if (!allMarkersData[selected_district]) {
        console.warn(`No data found for district: ${selected_district}`);
        return;
    }
    
    let districtMarkers = allMarkersData[selected_district]; 

    if (category === 'all') {
        districtMarkers.forEach(location => addMarker(location));
    } else {
        districtMarkers.forEach(location => {
            if (location.type && location.type.toLowerCase().replace(/\s+/g, '') === category) {
                addMarker(location);
            }
        });
    }
    
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
}

function addMarker(location) {
    const facilityType = location.type ? location.type.toLowerCase().replace(/\s+/g, '') : "mcf";
    const icon = customIcons[facilityType] || customIcons.mcf; // Default icon

    const marker = L.marker([location.lat, location.lng], { icon: icon })
        .bindPopup(`<b>${location.type.toUpperCase()}</b><br>${location.name}<br>Type: ${location.code}<br>Status: ${location.status}`);

    window.markerLayer.addLayer(marker);
}

function findMinMaxCoordinates(coordinates) {
  const longitudes = coordinates.map((coord) => coord[0]);
  const latitudes = coordinates.map((coord) => coord[1]);

  const minLong = Math.min(...longitudes);
  const maxLong = Math.max(...longitudes);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);

  return { minLong, maxLong, minLat, maxLat };
}
