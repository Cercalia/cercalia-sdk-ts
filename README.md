# Cercalia SDK for TypeScript

The official, type-safe TypeScript SDK for [Cercalia](https://www.cercalia.com/) web services. Built by [Nexus Geographics](https://www.nexusgeographics.com/), this SDK enables you to integrate powerful location-based features like geocoding, routing, and POI search into your Node.js and browser applications.

[![Cercalia](https://img.shields.io/badge/Powered%20by-Cercalia-blue)](https://www.cercalia.com)
[![Nexus Geographics](https://img.shields.io/badge/Product%20of-Nexus%20Geographics-green)](https://www.nexusgeographics.com)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![npm version](https://img.shields.io/npm/v/@cercalia/sdk.svg)](https://www.npmjs.com/package/@cercalia/sdk)

## 🌟 About Cercalia

[**Cercalia**](https://www.cercalia.com/) is a comprehensive SaaS geospatial platform developed by [**Nexus Geographics**](https://www.nexusgeographics.com/), a leading company in geospatial technology and innovation. Cercalia provides enterprise-grade mapping, geocoding, routing, and location intelligence services, with exceptional coverage of European markets and advanced spatial analysis capabilities.

Trusted by leading enterprises across logistics, emergency services, fleet management, and smart city solutions, Cercalia delivers the precision and reliability that mission-critical applications demand.

### Why Choose Cercalia?

- **Global Coverage**: Based on TomTom content, enriched with OpenStreetMap data
- **European Leadership**: Unmatched data quality and coverage across all of Europe, with particular strength in Western, Central, and Southern regions—ideal for pan-European applications and businesses seeking reliable, up-to-date geospatial information
- **Live & Historical Traffic Data**: Global coverage of road incidents, congestion, closures, traffic-based ETAs, and routing with live or expected traffic
- **Enterprise-Ready**: Built for scale with high availability, performance SLAs, and dedicated support
- **Comprehensive Platform**: 12+ geospatial services accessible through modern, type-safe SDKs
- **Innovation Leader**: Powered by Nexus Geographics' 25+ years of GIS expertise

**Learn More:**
- 🌐 Official Website: [www.cercalia.com](https://www.cercalia.com)
- 📝 Sign Up: [clients.cercalia.com/register](https://clients.cercalia.com/register)
- 🏢 Nexus Geographics: [www.nexusgeographics.com](https://www.nexusgeographics.com)
- 🐦 Twitter: [@nexusgeographics](https://x.com/nexusgeographic)
- 💼 LinkedIn: [Nexus Geographics](https://www.linkedin.com/company/nexus-geographics/)

## ✨ Features

- **🛡️ Type-Safe**: Built with TypeScript strict mode—zero `any` types, full IntelliSense support
- **🌐 Universal**: Works seamlessly in Node.js (ESM/CommonJS) and browsers (via bundler)
- **📦 Modern Architecture**: Clean, modular design with tree-shakeable exports
- **🔄 Comprehensive Services**: Access 12+ geospatial services
- **⚡ Resilient**: Built-in retry logic and robust error handling
- **📝 Well-Documented**: Inline JSDoc comments and comprehensive examples

## 🚀 Installation

```bash
npm install @cercalia/sdk
# or
yarn add @cercalia/sdk
# or
pnpm add @cercalia/sdk
```

## 🔑 Getting Started

### 1. Get Your API Key

Register for a free Cercalia account and obtain your API key:

👉 **[Register here](https://clients.cercalia.com/register)**

### 2. Quick Example

```typescript
import { setConfig, GeocodingService, RoutingService } from '@cercalia/cercalia-sdk';

// Configure the SDK
setConfig({
  cercalia: {
    apiKey: 'YOUR_API_KEY_HERE',
    baseUrl: 'https://lb.cercalia.com/services/v2/json'
  }
});

// Geocode an address
const geocoding = new GeocodingService();
const locations = await geocoding.geocode({
  street: 'Paseo de la Castellana, 1',
  locality: 'Madrid',
  countryCode: 'ESP'
});

console.log(`Found: ${locations[0].name}`);
console.log(`Coordinates: ${locations[0].coord.lat}, ${locations[0].coord.lng}`);

// Calculate a route
const routing = new RoutingService();
const route = await routing.calculateRoute(
  locations[0].coord,
  { lat: 41.387015, lng: 2.170047 } // Barcelona
);

console.log(`Distance: ${(route.distance / 1000).toFixed(2)} km`);
console.log(`Duration: ${(route.duration / 60).toFixed(0)} minutes`);
```

> **Security Note**: Never expose your API key in client-side code for production applications. Use environment variables or a backend proxy to authenticate requests.

## 🛠️ Available Services

| Service | Description | Class |
|---------|-------------|-------|
| **Geocoding** | Convert addresses to geographic coordinates | `GeocodingService` |
| **Reverse Geocoding** | Get addresses from coordinates | `ReverseGeocodingService` |
| **Routing** | Calculate optimal routes with turn-by-turn directions | `RoutingService` |
| **Suggest** | Autocomplete and place search suggestions | `SuggestService` |
| **POI Search** | Find Points of Interest near locations | `POIService` |
| **Isochrones** | Calculate reachability areas (drive time/distance) | `IsochroneService` |
| **Proximity** | Distance calculations and nearest neighbor search | `ProximityService` |
| **Geofencing** | Point-in-polygon and spatial boundary operations | `GeofencingService` |
| **Static Maps** | Generate static map images | `StaticMapsService` |
| **Snap to Road** | Match GPS traces to road network | `SnapToRoadService` |
| **Geoment** | Geographic element queries and geometries | `GeomentService` |

## 📚 Documentation

- **📖 SDK API Reference**: [docs.cercalia.com/sdk/docs/ts/](https://docs.cercalia.com/sdk/docs/ts/)
- **📘 Official Cercalia API Docs**: [docs.cercalia.com/docs/](https://docs.cercalia.com/docs/)
- **💡 Examples**: Browse the [`examples/`](./examples) directory for runnable code samples

## 🤝 Support & Community

Need help or have questions?

- **Documentation**: [docs.cercalia.com](https://docs.cercalia.com)
- **Support Portal**: Available through your Cercalia dashboard
- **Issues**: [GitHub Issues](https://github.com/cercalia/cercalia-sdk-ts/issues)

## 📄 License

This SDK is provided for use with Cercalia web services. Please refer to your Cercalia service agreement for terms of use.

---

<p align="center">
  <strong>Built with ❤️ by <a href="https://www.nexusgeographics.com">Nexus Geographics</a></strong><br>
  <a href="https://www.cercalia.com">www.cercalia.com</a> • 
  <a href="https://x.com/nexusgeographic">Twitter</a> • 
  <a href="https://www.linkedin.com/company/nexus-geographics/">LinkedIn</a>
</p>
