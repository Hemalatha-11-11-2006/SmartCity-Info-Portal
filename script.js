// ===== GLOBAL VARIABLES =====
let map;
let markers = [];
let placesService;
let infoWindow;
let speechRecognition;
let isListening = false;
let currentCity = 'chennai';
let userLocation = null;

// City coordinates
const cityCoordinates = {
    chennai: { lat: 13.0827, lng: 80.2707 },
    bangalore: { lat: 12.9716, lng: 77.5946 },
    mumbai: { lat: 19.0760, lng: 72.8777 },
    delhi: { lat: 28.7041, lng: 77.1025 }
};

// Mock place data with images
const mockPlaces = {
    chennai: [
        {
            id: 1,
            name: "Taj Coromandel",
            type: "hotel",
            rating: 4.8,
            price: "$$$$",
            address: "37, Mahatma Gandhi Rd, Nunganbakkam",
            phone: "+91 44 6600 2827",
            hours: "24/7",
            description: "Luxury 5-star hotel with world-class amenities",
            image: "images/taj.avif", 
            lat: 13.0600,
            lng: 80.2500
        },
        {
            id: 2,
            name: "Marina Beach",
            type: "beach",
            rating: 4.5,
            price: "Free",
            address: "Beach Road, Chennai",
            phone: "N/A",
            hours: "5 AM - 9 PM",
            description: "Longest natural urban beach in India",
            image: "images/Marina_Beach.avif",
            lat: 13.0500,
            lng: 80.2825
        },
        {
            id: 3,
            name: "Murugan Idli Shop",
            type: "restaurant",
            rating: 4.7,
            price: "$",
            address: "TTK Road, Alwarpet",
            phone: "+91 44 2499 2525",
            hours: "6 AM - 11 PM",
            description: "Famous for authentic South Indian cuisine",
            image: "images/murugan.avif",
            lat: 13.0400,
            lng: 80.2600
        },
        {
            id: 4,
            name: "Phoenix MarketCity",
            type: "mall",
            rating: 4.3,
            price: "$$$",
            address: "142, Velachery Main Rd, Velachery",
            phone: "+91 44 6633 8800",
            hours: "10 AM - 10 PM",
            description: "One of the largest shopping malls in Chennai",
            image: "images/phonix",
            lat: 13.0100,
            lng: 80.2200
        },
        {
            id: 5,
            name: "Guindy National Park",
            type: "park",
            rating: 4.6,
            price: "₹50",
            address: "Range Guindy, Chennai",
            phone: "+91 44 2235 0541",
            hours: "9 AM - 5:30 PM",
            description: "Protected area of tropical dry evergreen forest",
            image: "images/tiger.jpg",
            lat: 13.0050,
            lng: 80.2350
        },
        {
            id: 6,
            name: "Express Avenue Mall",
            type: "shopping",
            rating: 4.4,
            price: "$$$",
            address: "White's Road, Royapettah",
            phone: "+91 44 2846 4444",
            hours: "10 AM - 10 PM",
            description: "Premium shopping destination with luxury brands",
            image: "express.jpg",
            lat: 13.0550,
            lng: 80.2650
        },
        {
            id: 7,
            name: "PVR Skywalk",
            type: "cinema",
            rating: 4.2,
            price: "$$",
            address: "Anna Nagar, Chennai",
            phone: "+91 44 6655 7788",
            hours: "10 AM - 1 AM",
            description: "Modern multiplex with IMAX and premium screens",
            image: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800",
            lat: 13.0850,
            lng: 80.2100
        }
    ]
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    // Hide loading screen after 2 seconds
    setTimeout(() => {
        document.getElementById('loadingScreen').style.display = 'none';
    }, 2000);
    
    // Initialize event listeners
    initEventListeners();
    
    // Get user location
    getUserLocation();
});

// Initialize Google Map
function initMap() {
    const defaultLocation = cityCoordinates[currentCity];
    
    map = new google.maps.Map(document.getElementById('map'), {
        center: defaultLocation,
        zoom: 13,
        styles: [
            {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }]
            }
        ]
    });
    
    infoWindow = new google.maps.InfoWindow();
    placesService = new google.maps.places.PlacesService(map);
    
    // Add markers for current city
    addCityMarkers();
    
    // Update marker count
    updateMarkerCount();
}

// ===== EVENT LISTENERS =====
function initEventListeners() {
    // City selection
    document.getElementById('citySelect').addEventListener('change', function() {
        currentCity = this.value;
        updateMapToCity();
        searchNearby();
    });
    
    // Voice search
    document.getElementById('voiceBtn').addEventListener('click', startVoiceSearch);
    document.getElementById('stopVoice').addEventListener('click', stopVoiceRecognition);
    document.getElementById('chatVoiceBtn').addEventListener('click', startVoiceChat);
    
    // Search
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') performSearch();
    });
    
    // Category filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterPlaces(this.dataset.type);
        });
    });
    
    // Map controls
    document.getElementById('locateMe').addEventListener('click', locateUser);
    document.getElementById('resetView').addEventListener('click', resetMapView);
    
    // Chat
    document.getElementById('sendChat').addEventListener('click', sendChatMessage);
    document.getElementById('chatInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') sendChatMessage();
    });
    
    // Quick questions
    document.querySelectorAll('.quick-q').forEach(btn => {
        btn.addEventListener('click', function() {
            const question = this.dataset.q;
            document.getElementById('chatInput').value = question;
            sendChatMessage();
        });
    });
    
    // Modal
    document.getElementById('closeModal').addEventListener('click', closePlaceModal);
}

// ===== MAP FUNCTIONS =====
function updateMapToCity() {
    const newLocation = cityCoordinates[currentCity];
    map.setCenter(newLocation);
    map.setZoom(13);
    
    // Clear old markers
    clearMarkers();
    
    // Add new markers
    addCityMarkers();
    searchNearby();
}

function addCityMarkers() {
    const places = mockPlaces[currentCity] || [];
    
    places.forEach(place => {
        const marker = new google.maps.Marker({
            position: { lat: place.lat, lng: place.lng },
            map: map,
            title: place.name,
            icon: getMarkerIcon(place.type)
        });
        
        marker.addListener('click', () => {
            showPlaceDetails(place);
            map.setCenter(marker.getPosition());
            map.setZoom(15);
        });
        
        markers.push(marker);
    });
    
    updateMarkerCount();
}

function getMarkerIcon(type) {
    const iconColors = {
        hotel: '#4285F4',     // Blue
        restaurant: '#EA4335', // Red
        park: '#34A853',      // Green
        beach: '#FBBC05',     // Yellow
        mall: '#8E44AD',      // Purple
        cinema: '#E67E22',    // Orange
        shopping: '#2ECC71'   // Light Green
    };
    
    return {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: iconColors[type] || '#666666',
        fillOpacity: 0.9,
        strokeWeight: 2,
        strokeColor: '#FFFFFF',
        scale: 10
    };
}

function clearMarkers() {
    markers.forEach(marker => marker.setMap(null));
    markers = [];
}

function updateMarkerCount() {
    document.getElementById('markerCount').textContent = markers.length;
}

function locateUser() {
    if (userLocation) {
        map.setCenter(userLocation);
        map.setZoom(15);
        
        // Add user marker
        new google.maps.Marker({
            position: userLocation,
            map: map,
            title: "Your Location",
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeWeight: 3,
                strokeColor: '#FFFFFF',
                scale: 8
            }
        });
        
        // Search nearby
        searchNearbyUser();
    } else {
        alert("Location not available. Please enable location services.");
    }
}

function resetMapView() {
    const cityLocation = cityCoordinates[currentCity];
    map.setCenter(cityLocation);
    map.setZoom(13);
}

// ===== SEARCH FUNCTIONS =====
function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;
    
    // Show loading
    showLoadingResults();
    
    // Simulate search with mock data
    setTimeout(() => {
        const results = mockSearch(query);
        displayResults(results);
        highlightSearchOnMap(results);
    }, 1000);
}

function mockSearch(query) {
    const places = mockPlaces[currentCity] || [];
    const queryLower = query.toLowerCase();
    
    return places.filter(place => 
        place.name.toLowerCase().includes(queryLower) ||
        place.type.toLowerCase().includes(queryLower) ||
        place.description.toLowerCase().includes(queryLower)
    );
}

function searchNearby() {
    const cityLocation = cityCoordinates[currentCity];
    
    const request = {
        location: cityLocation,
        radius: '5000',
        type: ['restaurant', 'park', 'museum', 'shopping_mall']
    };
    
    placesService.nearbySearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK) {
            // Add some Google Places results
            addGooglePlacesMarkers(results.slice(0, 5));
        }
    });
}

function searchNearbyUser() {
    if (!userLocation) return;
    
    const request = {
        location: userLocation,
        radius: '2000',
        type: ['restaurant', 'cafe', 'park']
    };
    
    placesService.nearbySearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK) {
            // Add user nearby markers
            addGooglePlacesMarkers(results.slice(0, 3));
        }
    });
}

function addGooglePlacesMarkers(places) {
    places.forEach(place => {
        const marker = new google.maps.Marker({
            position: place.geometry.location,
            map: map,
            title: place.name,
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                fillColor: '#666666',
                fillOpacity: 0.7,
                strokeWeight: 2,
                strokeColor: '#FFFFFF',
                scale: 8
            }
        });
        
        marker.addListener('click', () => {
            infoWindow.setContent(`
                <div style="padding: 10px;">
                    <h3 style="margin: 0 0 5px 0;">${place.name}</h3>
                    <p style="margin: 0; color: #666;">${place.vicinity}</p>
                    <p style="margin: 5px 0 0 0;">
                        <strong>Rating:</strong> ${place.rating || 'N/A'}/5
                    </p>
                </div>
            `);
            infoWindow.open(map, marker);
        });
        
        markers.push(marker);
    });
    
    updateMarkerCount();
}

function filterPlaces(type) {
    const places = mockPlaces[currentCity] || [];
    
    if (type === 'all') {
        displayResults(places);
        showAllMarkers();
    } else {
        const filtered = places.filter(place => place.type === type);
        displayResults(filtered);
        filterMarkers(type);
    }
}

function filterMarkers(type) {
    markers.forEach(marker => {
        const placeName = marker.getTitle();
        const place = mockPlaces[currentCity]?.find(p => p.name === placeName);
        
        if (place && place.type === type) {
            marker.setMap(map);
        } else {
            marker.setMap(null);
        }
    });
}

function showAllMarkers() {
    markers.forEach(marker => marker.setMap(map));
}

function highlightSearchOnMap(results) {
    // Clear all markers first
    clearMarkers();
    
    // Add markers for search results
    results.forEach(place => {
        const marker = new google.maps.Marker({
            position: { lat: place.lat, lng: place.lng },
            map: map,
            title: place.name,
            icon: getMarkerIcon(place.type),
            animation: google.maps.Animation.DROP
        });
        
        marker.addListener('click', () => {
            showPlaceDetails(place);
        });
        
        markers.push(marker);
    });
    
    if (results.length > 0) {
        // Center map on first result
        map.setCenter({ lat: results[0].lat, lng: results[0].lng });
        map.setZoom(14);
    }
    
    updateMarkerCount();
}

// ===== DISPLAY FUNCTIONS =====
function showLoadingResults() {
    const container = document.getElementById('resultsContainer');
    container.innerHTML = `
        <div class="empty-state">
            <div class="loading-spinner"></div>
            <h4>Searching...</h4>
            <p>Finding the best places for you</p>
        </div>
    `;
}

function displayResults(results) {
    const container = document.getElementById('resultsContainer');
    const countElement = document.getElementById('resultsCount');
    
    countElement.textContent = `${results.length} results`;
    
    if (results.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-search"></i>
                <h4>No places found</h4>
                <p>Try a different search term</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = results.map(place => `
        <div class="place-card" onclick="showPlaceDetails(${JSON.stringify(place).replace(/"/g, '&quot;')})">
            <div class="place-card-header">
                <h4>${place.name}</h4>
                <div class="place-rating">
                    <i class="fas fa-star"></i> ${place.rating}
                </div>
            </div>
            <img src="${place.image}" alt="${place.name}" class="place-image-small" onerror="this.src='https://via.placeholder.com/800x400/667eea/ffffff?text=${place.type}'">
            <div class="place-info-small">
                <span><i class="fas fa-${getTypeIcon(place.type)}"></i> ${place.type.toUpperCase()}</span>
                <span><i class="fas fa-rupee-sign"></i> ${place.price}</span>
            </div>
            <p style="color: #666; font-size: 14px; margin: 10px 0;">${place.description}</p>
            <div class="place-tags">
                <span class="tag">${place.type}</span>
                <span class="tag">${place.price}</span>
                <span class="tag">${place.hours}</span>
            </div>
        </div>
    `).join('');
}

function getTypeIcon(type) {
    const icons = {
        hotel: 'hotel',
        restaurant: 'utensils',
        park: 'tree',
        beach: 'umbrella-beach',
        mall: 'shopping-cart',
        cinema: 'film',
        shopping: 'store'
    };
    return icons[type] || 'map-marker-alt';
}

// ===== PLACE DETAILS MODAL =====
function showPlaceDetails(place) {
    document.getElementById('placeName').textContent = place.name;
    document.getElementById('placeType').textContent = place.type.toUpperCase();
    document.getElementById('placeRating').innerHTML = `<i class="fas fa-star"></i> ${place.rating}`;
    document.getElementById('placePrice').textContent = place.price;
    document.getElementById('placeDescription').textContent = place.description;
    document.getElementById('placeAddress').textContent = place.address;
    document.getElementById('placePhone').textContent = place.phone;
    document.getElementById('placeHours').textContent = place.hours;
    
    const imageDiv = document.getElementById('placeImage');
    imageDiv.innerHTML = `<img src="${place.image}" alt="${place.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 10px;" onerror="this.src='https://via.placeholder.com/500x300/667eea/ffffff?text=${place.type}'">`;
    
    document.getElementById('placeModal').style.display = 'flex';
    
    // Set up direction button
    document.getElementById('getDirections').onclick = function() {
        getDirections(place);
    };
    
    // Set up save button
    document.getElementById('savePlace').onclick = function() {
        savePlace(place);
    };
}

function closePlaceModal() {
    document.getElementById('placeModal').style.display = 'none';
}

function getDirections(place) {
    if (userLocation) {
        const directionsUrl = `https://www.google.com/maps/dir/${userLocation.lat()},${userLocation.lng()}/${place.lat},${place.lng}`;
        window.open(directionsUrl, '_blank');
        
        // Add chat message
        addChatMessage(`Getting directions to ${place.name}...`, 'bot');
    } else {
        const directionsUrl = `https://www.google.com/maps/dir//${place.lat},${place.lng}`;
        window.open(directionsUrl, '_blank');
    }
}

function savePlace(place) {
    const saved = JSON.parse(localStorage.getItem('savedPlaces') || '[]');
    saved.push(place);
    localStorage.setItem('savedPlaces', JSON.stringify(saved));
    
    alert(`✅ ${place.name} saved to favorites!`);
    addChatMessage(`I've saved ${place.name} to your favorites!`, 'bot');
}

// ===== VOICE FUNCTIONS =====
function startVoiceSearch() {
    startVoiceRecognition('search');
}

function startVoiceChat() {
    startVoiceRecognition('chat');
}

function startVoiceRecognition(type) {
    if (!('webkitSpeechRecognition' in window)) {
        alert('Voice recognition is not supported in your browser. Try Chrome.');
        return;
    }
    
    speechRecognition = new webkitSpeechRecognition();
    speechRecognition.continuous = false;
    speechRecognition.interimResults = true;
    speechRecognition.lang = 'en-US';
    
    const voiceStatus = document.getElementById('voiceStatus');
    const voiceText = document.getElementById('voiceText');
    
    voiceStatus.style.display = 'flex';
    voiceText.textContent = 'Listening...';
    isListening = true;
    
    speechRecognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        voiceText.textContent = transcript;
        
        if (event.results[0].isFinal) {
            setTimeout(() => {
                processVoiceCommand(transcript, type);
                voiceStatus.style.display = 'none';
                isListening = false;
            }, 1000);
        }
    };
    
    speechRecognition.onerror = function(event) {
        console.error('Speech recognition error:', event.error);
        voiceText.textContent = 'Error: ' + event.error;
        isListening = false;
    };
    
    speechRecognition.onend = function() {
        if (isListening) {
            voiceStatus.style.display = 'none';
            isListening = false;
        }
    };
    
    speechRecognition.start();
}

function stopVoiceRecognition() {
    if (speechRecognition && isListening) {
        speechRecognition.stop();
        isListening = false;
        document.getElementById('voiceStatus').style.display = 'none';
    }
}

function processVoiceCommand(transcript, type) {
    const command = transcript.toLowerCase();
    
    if (type === 'search') {
        document.getElementById('searchInput').value = command;
        performSearch();
        addChatMessage(`Searching for: "${command}"`, 'bot');
    } else if (type === 'chat') {
        document.getElementById('chatInput').value = command;
        sendChatMessage();
    }
}

// ===== CHATBOT FUNCTIONS =====
function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message
    addChatMessage(message, 'user');
    input.value = '';
    
    // Process after delay
    setTimeout(() => {
        const response = generateAIResponse(message);
        addChatMessage(response, 'bot');
        
        // If it's a search query, perform search
        if (message.toLowerCase().includes('find') || 
            message.toLowerCase().includes('show') || 
            message.toLowerCase().includes('search')) {
            document.getElementById('searchInput').value = message;
            setTimeout(() => performSearch(), 500);
        }
    }, 1000);
}

function addChatMessage(message, sender) {
    const container = document.getElementById('chatMessages');
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    if (sender === 'bot') {
        messageDiv.innerHTML = `
            <div class="avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="content">
                <p>${formatChatResponse(message)}</p>
            </div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div style="display: flex; justify-content: flex-end; width: 100%;">
                <div style="background: linear-gradient(135deg, #4285F4, #34A853); color: white; padding: 15px; border-radius: 15px; max-width: 80%;">
                    <p style="margin: 0;">${message}</p>
                </div>
            </div>
        `;
    }
    
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

function formatChatResponse(text) {
    // Add emojis and formatting
    let formatted = text
        .replace(/hotel(s)?/gi, '🏨 $&')
        .replace(/restaurant(s)?/gi, '🍴 $&')
        .replace(/park(s)?/gi, '🌳 $&')
        .replace(/beach(es)?/gi, '🏖️ $&')
        .replace(/mall(s)?/gi, '🛍️ $&')
        .replace(/cinema(s)?/gi, '🎬 $&')
        .replace(/shopping/gi, '🛒 $&')
        .replace(/budget/gi, '💰 $&')
        .replace(/cheap/gi, '💸 $&')
        .replace(/expensive/gi, '💎 $&')
        .replace(/best/gi, '⭐ $&');
    
    return formatted;
}

function generateAIResponse(query) {
    const lowerQuery = query.toLowerCase();
    const places = mockPlaces[currentCity] || [];
    
    // Pattern matching for common queries
    if (lowerQuery.includes('hotel') && lowerQuery.includes('beach')) {
        const beachHotels = places.filter(p => p.type === 'hotel');
        if (beachHotels.length > 0) {
            return `🏨 **Beach Hotels in ${currentCity.charAt(0).toUpperCase() + currentCity.slice(1)}:**\n\n` +
                   beachHotels.map(h => `• **${h.name}** (⭐ ${h.rating}) - ${h.price}\n  ${h.description}`).join('\n\n') +
                   `\n\nI've marked them on the map for you!`;
        }
    }
    
    if (lowerQuery.includes('budget') || lowerQuery.includes('cheap')) {
        const budgetPlaces = places.filter(p => p.price === '$' || p.price === 'Free');
        if (budgetPlaces.length > 0) {
            return `💰 **Budget-friendly places in ${currentCity}:**\n\n` +
                   budgetPlaces.map(p => `• **${p.name}** (${p.type}) - ${p.price}\n  ⭐ ${p.rating}`).join('\n\n');
        }
    }
    
    if (lowerQuery.includes('restaurant')) {
        const restaurants = places.filter(p => p.type === 'restaurant');
        if (restaurants.length > 0) {
            return `🍴 **Top Restaurants in ${currentCity}:**\n\n` +
                   restaurants.map(r => `• **${r.name}** - ${r.price} (⭐ ${r.rating})\n  ${r.description}`).join('\n\n');
        }
    }
    
    if (lowerQuery.includes('park')) {
        const parks = places.filter(p => p.type === 'park');
        if (parks.length > 0) {
            return `🌳 **Parks in ${currentCity}:**\n\n` +
                   parks.map(p => `• **${p.name}** - ${p.price} entry\n  ⭐ ${p.rating}\n  ${p.description}`).join('\n\n');
        }
    }
    
    if (lowerQuery.includes('mall') || lowerQuery.includes('shopping')) {
        const malls = places.filter(p => p.type === 'mall' || p.type === 'shopping');
        if (malls.length > 0) {
            return `🛍️ **Shopping Destinations in ${currentCity}:**\n\n` +
                   malls.map(m => `• **${m.name}** - ${m.price} (⭐ ${m.rating})\n  ${m.description}`).join('\n\n');
        }
    }
    
    // Default response
    return `I found several places in ${currentCity} for you! Here are some suggestions:\n\n` +
           `🏨 **Hotels:** ${places.filter(p => p.type === 'hotel').length} options\n` +
           `🍴 **Restaurants:** ${places.filter(p => p.type === 'restaurant').length} options\n` +
           `🌳 **Parks:** ${places.filter(p => p.type === 'park').length} options\n` +
           `🏖️ **Beaches:** ${places.filter(p => p.type === 'beach').length} options\n\n` +
           `Try asking me about specific categories or use the search bar above!`;
}

// ===== LOCATION FUNCTIONS =====
function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                userLocation = new google.maps.LatLng(
                    position.coords.latitude,
                    position.coords.longitude
                );
                document.getElementById('userLocation').textContent = 
                    `Location: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`;
            },
            error => {
                console.error("Geolocation error:", error);
                document.getElementById('userLocation').textContent = "Location: Not available";
            }
        );
    }
}

// ===== UTILITY FUNCTIONS =====
window.showPlaceDetails = showPlaceDetails;
window.closePlaceModal = closePlaceModal;

// Global functions for HTML onclick
function simulateVertexAI() {
    addChatMessage("🔮 **Vertex AI Analysis:** Based on your preferences and current context, I recommend:\n\n1. **Morning:** Visit parks and beaches\n2. **Afternoon:** Indoor malls and restaurants\n3. **Evening:** Cinemas and shopping complexes\n\nThis recommendation considers weather, time, and crowd data!", 'bot');
}

// Initialize on window load
window.onload = function() {
    setTimeout(() => {
        if (typeof google !== 'undefined') {
            initMap();
        }
    }, 1000);
};