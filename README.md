# WebCraft CDN

[Play WebCraft](https://xreamm1.github.io/webcraft-cdn/game/)

The `game/` directory contains the supplied WebCraft 26.3.10 browser build, including the WebAssembly client, textures and sound objects. GitHub Pages serves the complete build. jsDelivr is reserved for the existing versioned launcher because the full game exceeds its size limits.

`game-manifest.json` records every game file with its byte count and SHA-256 digest. `manifest.json` retains the launcher manifest. Built-in private relay credentials are excluded; configure a relay in the game when needed. Personal worlds and account data are not included.

The Java client JAR and PrismLauncher assets are not needed separately: the supplied browser build contains its prepared assets. Project code notices are in LICENSE and NOTICE; those licenses do not relicense third-party game content.
