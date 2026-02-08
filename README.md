# ZenCanvas Ultimate - Progressive Web App

Eine interaktive Zen-Canvas mit 5 verschiedenen Physik-Simulationen, optimiert als Progressive Web App für alle Smartphones.

## 🌟 Features

- **5 Physik-Engines:**
  - 🏖️ **Sand**: Realistische Sandsimulation mit Partikelphysik
  - 💧 **Water**: Wellenausbreitung mit Ripple-Effekten
  - 🌱 **Grass**: Interaktive Grashalme mit Schwingungsphysik
  - 🎨 **Slime**: Elastisches Mesh mit Neon-Optik
  - 🪨 **Pebbles**: Rollende Steine mit Kollisionserkennung

- **PWA-Funktionen:**
  - ✅ Offline-fähig durch Service Worker
  - ✅ Installierbar auf iOS und Android
  - ✅ Vollbild-Modus ohne Browser-UI
  - ✅ Touch-optimierte Steuerung
  - ✅ Responsives Design für alle Bildschirmgrößen
  - ✅ Hardware-Beschleunigung aktiviert

## 📱 Installation

### Auf dem Smartphone:

1. **Dateien hochladen:**
   - Lade alle Dateien auf einen Webserver oder GitHub Pages hoch
   - Alternativ: Nutze einen lokalen Server (siehe unten)

2. **Installation als App:**
   - Öffne die URL in einem Browser (Chrome/Safari/Edge)
   - Warte auf die Installations-Benachrichtigung
   - Tippe auf "Installieren" oder nutze das Browser-Menü:
     - **Chrome Android**: Menü → "Zum Startbildschirm hinzufügen"
     - **Safari iOS**: Teilen → "Zum Home-Bildschirm"

### Lokaler Test:

```bash
# Mit Python Server
python -m http.server 8000

# Mit Node.js (npx http-server)
npx http-server -p 8000

# Mit PHP
php -S localhost:8000
```

Dann öffne: `http://localhost:8000`

## 🚀 Deployment

### GitHub Pages:
```bash
# 1. Repository erstellen und hochladen
git init
git add .
git commit -m "ZenCanvas PWA"
git remote add origin https://github.com/username/zencanvas.git
git push -u origin main

# 2. GitHub Pages aktivieren:
# Settings → Pages → Source: main branch
```

### Netlify/Vercel:
- Ziehe den Ordner einfach in das Netlify Drop-Interface
- Oder verbinde dein GitHub Repository

### Eigener Webserver:
- Lade alle Dateien in ein Verzeichnis hoch
- Stelle sicher, dass HTTPS aktiviert ist (für PWA erforderlich)

## 📁 Dateistruktur

```
zenDraw/
├── index.html          # Haupt-HTML mit UI
├── app.js              # Alle Physik-Engines
├── sw.js               # Service Worker (Offline-Support)
├── manifest.json       # PWA Manifest
└── icons/              # App-Icons (72px bis 512px)
    ├── icon-72.png
    ├── icon-96.png
    ├── icon-128.png
    ├── icon-144.png
    ├── icon-152.png
    ├── icon-192.png
    ├── icon-384.png
    └── icon-512.png
```

## 🎮 Bedienung

- **Touch/Maus**: Ziehe über den Bildschirm um zu interagieren
- **Engine wechseln**: Tippe auf die Icons in der Dock-Leiste
- **Reset**: Tippe auf das Zurücksetzen-Icon (↻)
- **UI ein/ausblenden**: Tippe auf den Pfeil-Button

## 🔧 Anpassungen

### Cache-Version aktualisieren (sw.js):
```javascript
const CACHE_NAME = 'zencanvas-v1.0.1'; // Version erhöhen
```

### Neue Engine hinzufügen (app.js):
```javascript
class MyEngine extends Engine {
    init() { /* Setup */ }
    interact(x, y, dx, dy, vel) { /* Touch-Handler */ }
    update() { /* Physik */ }
    draw() { /* Rendering */ }
}

// In engines-Object registrieren
const engines = {
    sand: new SandEngine(),
    myengine: new MyEngine()
};
```

### Farben ändern (index.html):
```css
:root {
    --glass: rgba(20, 20, 20, 0.65);
    --accent: #dcb170; /* Golden Accent */
}
```

## 🌐 Browser-Kompatibilität

- ✅ Chrome/Edge (Android/Desktop)
- ✅ Safari (iOS/macOS)
- ✅ Firefox (Android/Desktop)
- ✅ Samsung Internet
- ✅ Opera

**Mindestanforderungen:**
- Canvas 2D API
- Service Worker Support
- Web App Manifest Support

## 🐛 Troubleshooting

**App wird nicht installiert:**
- HTTPS ist erforderlich (außer localhost)
- Prüfe Browser-Konsole auf Fehler
- Stelle sicher, dass manifest.json korrekt geladen wird

**Performance-Probleme:**
- Reduziere `pixelRatio` in app.js (Zeile 6)
- Verringere Partikelanzahl in den Engines

**Icons werden nicht angezeigt:**
- Prüfe, ob alle Icon-Dateien vorhanden sind
- Cache leeren und neu laden

## 📄 Lizenz

MIT License - Frei nutzbar für private und kommerzielle Projekte

## 🙏 Credits

Entwickelt als serverless Progressive Web App
Optimiert für Touch-Interfaces und mobile Performance

---

**Viel Spaß mit ZenCanvas! 🎨✨**
