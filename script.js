document.addEventListener('DOMContentLoaded', function() {
    // UI Elements
    var timeDisplay = document.getElementById('time-display');
    var weatherDisplay = document.getElementById('weather-display');
    var weatherTemp = document.getElementById('weather-temp');
    var weatherIcon = document.getElementById('weather-icon');
    
    var settingsTrigger = document.querySelector('.settings-trigger');
    var settingsModal = document.getElementById('settings-modal');
    var closeSettings = document.getElementById('close-settings');
    var timezoneSelect = document.getElementById('timezone-select');
    var timeSizeSelect = document.getElementById('time-size-select');
    
    var addressInput = document.getElementById('address-input');
    var updateWeatherBtn = document.getElementById('update-weather-btn');
    var weatherStatus = document.getElementById('weather-status');
    var weatherIntervalSelect = document.getElementById('weather-interval-select');
    
    var fontUpload = document.getElementById('font-upload');
    var photoUpload = document.getElementById('photo-upload');
    var photoPreviewContainer = document.getElementById('photo-preview-container');
    
    var bg1 = document.getElementById('bg-1');
    var bg2 = document.getElementById('bg-2');
    
    // State
    var userPhotos = [];
    var currentPhotoIndex = 0;
    var activeBg = 1;
    var selectedTimezone = 'UTC'; // Safe fallback
    try {
        selectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch(e) {}
    var timeOffsetMs = 0;
    var weatherIntervalId = null;

    // Setup Timezones
    function populateTimezones() {
        var timezones = [];
        try {
            if (typeof Intl.supportedValuesOf === 'function') {
                timezones = Intl.supportedValuesOf('timeZone');
            } else {
                throw new Error("Not supported");
            }
        } catch (e) {
            timezones = [
                'UTC', 'GMT', 'Asia/Seoul', 'Asia/Tokyo', 'Asia/Shanghai', 
                'America/New_York', 'America/Los_Angeles', 'America/Chicago', 
                'Europe/London', 'Europe/Paris', 'Europe/Berlin', 
                'Australia/Sydney', 'Pacific/Honolulu'
            ];
            // Ensure the user's current timezone is in the list
            if (timezones.indexOf(selectedTimezone) === -1) {
                timezones.push(selectedTimezone);
            }
        }

        for (var i = 0; i < timezones.length; i++) {
            var tz = timezones[i];
            var option = document.createElement('option');
            option.value = tz;
            option.textContent = tz;
            if (tz === selectedTimezone) option.selected = true;
            timezoneSelect.appendChild(option);
        }
    }

    timezoneSelect.addEventListener('change', function(e) {
        selectedTimezone = e.target.value;
        updateTime();
    });

    // Time Font Size
    timeSizeSelect.addEventListener('input', function(e) {
        var sizeLevel = parseInt(e.target.value, 10);
        var fontSize = 2.5 + (sizeLevel * 1.5);
        timeDisplay.style.fontSize = fontSize + 'rem';
    });

    // XMLHttpRequest helper
    function getJSON(url, callback, errorCallback) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    try {
                        var data = JSON.parse(xhr.responseText);
                        callback(data);
                    } catch(e) {
                        if (errorCallback) errorCallback(e);
                    }
                } else {
                    if (errorCallback) errorCallback(new Error("Status: " + xhr.status));
                }
            }
        };
        xhr.send();
    }

    // Time Synchronization
    function syncTime(callback) {
        var startFetch = new Date().getTime();
        getJSON('https://worldtimeapi.org/api/timezone/Etc/UTC', function(data) {
            var endFetch = new Date().getTime();
            // IE11 doesn't parse all ISO8601 nicely, but worldtimeapi utc_datetime is fairly standard.
            // Using unixtime instead is safer
            var serverTime = data.unixtime * 1000;
            var localTime = startFetch + ((endFetch - startFetch) / 2);
            timeOffsetMs = serverTime - localTime;
            if (callback) callback();
        }, function(err) {
            // Silently fail and use local clock
            if (callback) callback();
        });
    }

    // Update Clock
    function updateTime() {
        var now = new Date(new Date().getTime() + timeOffsetMs);
        
        try {
            var options = {
                timeZone: selectedTimezone,
                hour: 'numeric',
                minute: '2-digit',
                hour12: false
            };
            var formattedTime = new Intl.DateTimeFormat('en-US', options).format(now);
            timeDisplay.textContent = formattedTime;
        } catch(e) {
            // IE11 fallback for timezone issue
            var h = now.getHours();
            var m = now.getMinutes();
            if (m < 10) m = '0' + m;
            timeDisplay.textContent = h + ':' + m;
        }
    }

    // Weather Data Fetching
    function fetchWeather(address) {
        weatherStatus.textContent = "Locating...";
        weatherStatus.style.color = "#aaa";
        
        // 1. Geocode
        var geoUrl = "https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent(address) + "&format=json&limit=1";
        getJSON(geoUrl, function(geoData) {
            if (!geoData || geoData.length === 0) {
                weatherStatus.textContent = "Location not found.";
                weatherStatus.style.color = "#ff6b6b";
                return;
            }
            
            var lat = geoData[0].lat;
            var lon = geoData[0].lon;
            weatherStatus.textContent = "Found: " + geoData[0].display_name.split(',')[0] + ". Fetching weather...";

            // 2. Fetch Weather from Open-Meteo
            var weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current_weather=true";
            getJSON(weatherUrl, function(weatherData) {
                var current = weatherData.current_weather;
                weatherTemp.textContent = Math.round(current.temperature) + '°';
                
                var code = current.weathercode;
                var icon = '☀️';
                if (code >= 1 && code <= 3) icon = '⛅';
                else if (code >= 45 && code <= 48) icon = '🌫️';
                else if (code >= 51 && code <= 67) icon = '🌧️';
                else if (code >= 71 && code <= 77) icon = '❄️';
                else if (code >= 80 && code <= 82) icon = '☔';
                else if (code >= 95 && code <= 99) icon = '⛈️';
                
                weatherIcon.textContent = icon;
                weatherDisplay.style.display = 'flex';
                weatherStatus.textContent = "Weather updated.";
                weatherStatus.style.color = "#69f0ae";
            }, function(err) {
                weatherStatus.textContent = "Error fetching weather.";
                weatherStatus.style.color = "#ff6b6b";
            });
        }, function(err) {
            weatherStatus.textContent = "Error geocoding address.";
            weatherStatus.style.color = "#ff6b6b";
        });
    }

    updateWeatherBtn.addEventListener('click', function() {
        var address = addressInput.value.replace(/^\s+|\s+$/g, '');
        if (address) {
            fetchWeather(address);
        }
    });

    function setWeatherInterval(minutes) {
        if (weatherIntervalId) clearInterval(weatherIntervalId);
        if (minutes > 0) {
            weatherIntervalId = setInterval(function() {
                var address = addressInput.value.replace(/^\s+|\s+$/g, '');
                if (address) fetchWeather(address);
            }, minutes * 60 * 1000);
        }
    }

    weatherIntervalSelect.addEventListener('change', function(e) {
        var minutes = parseInt(e.target.value, 10);
        setWeatherInterval(minutes);
    });

    // Custom Font Logic
    fontUpload.addEventListener('change', function(e) {
        var file = e.target.files[0];
        if (!file) return;

        var fontUrl = URL.createObjectURL(file);
        
        var existingStyle = document.getElementById('custom-font-style');
        if (existingStyle) existingStyle.parentNode.removeChild(existingStyle);

        var style = document.createElement('style');
        style.id = 'custom-font-style';
        style.innerHTML = 
            "@font-face {" +
                "font-family: 'Google Sans';" +
                "src: url('" + fontUrl + "') format('truetype');" +
                "font-weight: bold;" +
                "font-style: normal;" +
            "}";
        document.head.appendChild(style);
    });

    // Slideshow Logic
    photoUpload.addEventListener('change', function(e) {
        var files = e.target.files;
        if (!files || files.length === 0) return;
        
        userPhotos = [];
        for (var i = 0; i < files.length; i++) {
            userPhotos.push(URL.createObjectURL(files[i]));
        }
        
        // Update Preview
        photoPreviewContainer.innerHTML = '';
        for (var j = 0; j < userPhotos.length; j++) {
            var img = document.createElement('img');
            img.src = userPhotos[j];
            img.className = 'preview-thumb';
            photoPreviewContainer.appendChild(img);
        }
        
        currentPhotoIndex = 0;
        showNextPhoto(true);
    });

    function showNextPhoto(forceImmediate) {
        if (userPhotos.length === 0) return;
        
        var photoUrl = userPhotos[currentPhotoIndex];
        
        if (activeBg === 1) {
            bg2.style.backgroundImage = 'url("' + photoUrl + '")';
            bg2.classList.add('active');
            bg1.classList.remove('active');
            activeBg = 2;
        } else {
            bg1.style.backgroundImage = 'url("' + photoUrl + '")';
            bg1.classList.add('active');
            bg2.classList.remove('active');
            activeBg = 1;
        }
        
        currentPhotoIndex = (currentPhotoIndex + 1) % userPhotos.length;
    }

    // Settings Modal Toggle
    settingsTrigger.addEventListener('mouseenter', function() { settingsTrigger.style.opacity = '1'; });
    settingsTrigger.addEventListener('mouseleave', function() { settingsTrigger.style.opacity = '0'; });
    settingsTrigger.addEventListener('click', function() { settingsModal.classList.add('show'); });
    closeSettings.addEventListener('click', function() { settingsModal.classList.remove('show'); });

    // Initialization
    populateTimezones();
    
    // Default Weather
    addressInput.value = "Seoul, South Korea";
    fetchWeather(addressInput.value);
    setWeatherInterval(60); // Default to 1 hour

    syncTime(function() {
        updateTime();
        setInterval(updateTime, 1000);
    });
    
    // Fallback sync periodically (every hour)
    setInterval(function() { syncTime(); }, 60 * 60 * 1000);
    
    // Default background fallback if no photos uploaded
    bg1.style.backgroundImage = 'url("General Wallpaper.jpg")';

    // Change photo every 10 seconds
    setInterval(function() {
        showNextPhoto();
    }, 10000);

});
