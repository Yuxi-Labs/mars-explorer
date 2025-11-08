# Mars Explorer Assets

This folder contains static assets for the Mars Explorer application.

## Structure

```
assets/
├── images/
│   ├── rovers/          # Lumen MX-1 and future rover images
│   ├── terrain/         # Mars terrain and surface images
│   ├── ui/             # UI icons and graphics
│   └── backgrounds/    # Background images
├── audio/
│   ├── system/         # System sounds (beeps, alerts)
│   ├── events/         # Event-specific sounds
│   └── ambient/        # Ambient mission control sounds
└── data/
    ├── mars/           # Cached Mars data (terrain, weather)
    └── missions/       # Mission presets and configurations
```

## Usage

Assets are referenced from the Next.js `public` folder or imported directly in components.

For rover images and mission-critical assets, place them here and reference via absolute paths.

## Image Guidelines

- **Rover images**: PNG with transparency preferred
- **Terrain**: High-resolution JPG/WebP
- **UI elements**: SVG when possible for scalability
- **Backgrounds**: WebP for optimal compression

## Audio Guidelines

- **Format**: MP3 or OGG
- **Length**: Keep system sounds under 2 seconds
- **Volume**: Normalized to -3dB peak

---

**Add Lumen MX-1 rover image here when ready!**
