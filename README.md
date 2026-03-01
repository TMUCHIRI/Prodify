# Prodify

Flow-based music productivity extension for VS Code. Track your coding activity and get Spotify playlist recommendations that match your current focus level.

## Features

- **Activity Tracking**: Monitors keystrokes, file changes, and idle time
- **Flow State Detection**: Classifies your coding state (Deep Focus, Active, Idle)
- **Spotify Integration**: Secure OAuth 2.0 authentication with Spotify
- **Smart Recommendations**: Rule-based playlist suggestions based on your flow state
- **Privacy Controls**: Opt-in/out tracking, customizable thresholds, data export

## Getting Started

### Prerequisites

- Visual Studio Code 1.74.0 or higher
- Node.js 18+ and npm
- Spotify account (for music recommendations)

### Installation

1. Clone this repository
2. Run `npm install`
3. Press `F5` to open a new Extension Development Host window
4. The extension will activate automatically

### Spotify Setup

1. Register your app at [developer.spotify.com](https://developer.spotify.com)
2. Add redirect URI: `http://localhost:8888/callback`
3. Copy your Client ID and Client Secret
4. Configure in VS Code settings:
   - `prodify.spotifyClientId`: Your Spotify Client ID

### Usage

1. Open the Prodify sidebar (music icon in activity bar)
2. Click "Authenticate Spotify" to connect your account
3. Start coding - the extension tracks your activity automatically
4. View recommended playlists based on your current flow state

## Development

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch for changes
npm run watch

# Build webview
npm run build:webview

# Run tests
npm test

# Package extension
npm install -g @vscode/vsce
vsce package
```

## Project Structure

```
src/
├── extension.ts              # Main entry point
├── services/                 # Core services
├── ui/                       # React webview components
├── types/                    # TypeScript type definitions
├── utils/                    # Utility functions
└── config/                   # Configuration files
```

## License

MIT




