// Shared logic for Cercalia SDK Browser Examples

let currentService = null;

// Initialize SDK with the key from the UI
function updateConfig() {
    const apiKeyInput = document.getElementById('api-key');
    const statusEl = document.getElementById('config-status');
    if (!apiKeyInput) return;

    const apiKey = apiKeyInput.value;
    
    try {
        // Global configuration
        CercaliaSDK.setConfig({
            cercalia: { apiKey: apiKey },
            debug: true
        });

        // Determine which service to re-instantiate based on the page context
        const pageTitle = document.title.toLowerCase();
        if (pageTitle.includes('geocoding')) {
            currentService = new CercaliaSDK.GeocodingService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('geofencing')) {
            currentService = new CercaliaSDK.GeofencingService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('reverse geocoding')) {
            currentService = new CercaliaSDK.ReverseGeocodingService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('suggest')) {
            currentService = new CercaliaSDK.SuggestService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('routing')) {
            currentService = new CercaliaSDK.RoutingService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('isochrone')) {
            currentService = new CercaliaSDK.IsochroneService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('poi')) {
            currentService = new CercaliaSDK.PoiService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('proximity')) {
            currentService = new CercaliaSDK.ProximityService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('geoment')) {
            currentService = new CercaliaSDK.GeomentService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('snap to road')) {
            currentService = new CercaliaSDK.SnapToRoadService(CercaliaSDK.config.cercalia);
        } else if (pageTitle.includes('static maps')) {
            currentService = new CercaliaSDK.StaticMapsService(CercaliaSDK.config.cercalia);
        }
        
        // Visual feedback
        if (statusEl) {
            statusEl.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #009b4a;"></span> sdk reconfigured successfully';
            statusEl.style.color = '#009b4a';
            
            setTimeout(() => {
                statusEl.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #009b4a;"></span> sdk connected';
                statusEl.style.color = 'var(--text-muted)';
            }, 3000);
        }
    } catch (e) {
        if (statusEl) {
            statusEl.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #ef4444;"></span> configuration error: ' + e.message;
            statusEl.style.color = '#dc2626';
        }
    }
}

function getService() {
    if (!currentService) updateConfig();
    return currentService;
}

// UI Helpers
function log(id, data) {
    const el = document.getElementById(id);
    if (el) el.textContent = JSON.stringify(data, null, 2);
}

function setTab(btn, paneId) {
    const container = btn.closest('.tab-section');
    container.querySelectorAll('.tab-link').forEach(l => l.classList.remove('active'));
    container.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(paneId).classList.add('active');
}

function getPoints(id) {
    const el = document.getElementById(id);
    if (!el) return [];
    return el.value.split('\n')
        .filter(l => l.trim())
        .map((l, i) => {
            const [lat, lng] = l.split(',').map(s => parseFloat(s.trim()));
            return { id: `item-${i+1}`, coord: { lat, lng } };
        });
}

// Scroll Logic for Sidebar Navigation
window.addEventListener('scroll', () => {
    let curr = "";
    document.querySelectorAll('section').forEach(s => {
        if (pageYOffset >= s.offsetTop - 150) curr = s.id;
    });
    document.querySelectorAll('.nav-links a').forEach(a => {
        a.classList.remove('active');
        if (a.getAttribute('href') === `#${curr}`) a.classList.add('active');
    });
});

// Auto-init on load if api-key exists
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('api-key')) {
        updateConfig();
    }
});
