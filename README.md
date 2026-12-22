# Shardbound

A touch-first action RPG that runs in a browser. Create a hero in Haven, venture toward the center of the Wilds and decide when to return with your loot. Death costs you the hero. Gold and equipment left in the shared Vault survive.

## Play locally

Serve the repository from its root with Python 3. No package installation or bundling is required.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). For a phone, deploy the static files to an HTTPS host, open the game once online and add it to the Home Screen. After the service worker finishes caching assets, reload offline to verify installation.

## The first run

Choose one of 11 classes and enter the Wilds from Haven. Start near the coast, learn enemy attack patterns and look for the region boss. Return to Haven to store gear, adopt a pet or spend Runic Dust on enchantments. The 12 regions become harder as you approach the center.

| Desktop input | Action |
| --- | --- |
| WASD and mouse | Move, aim and fire |
| Space | Use class ability |
| 1 and 2 | Use potions |
| E and F | Interact and collect loot |
| I and R | Open inventory and recall |
| Esc | Pause |

## Implementation notes

- [World generation](js/world.js) and [game data](js/data.js) define the playable regions and encounters.
- [Actors](js/actors.js) and [game loop](js/game.js) handle combat and movement.
- [Save system](js/save.js) uses browser local storage. Clearing site data removes progress. Saves stay on the original device, browser and origin.
- [Service worker](sw.js) caches the game shell. Use a dedicated origin because activation clears other cache names on that origin.

Run `node checks/assets.cjs` after updating the game shell to catch missing offline files or invalid JavaScript.
