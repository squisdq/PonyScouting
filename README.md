# Pony Scouting

A mobile-first scouting app for **FIRST® Tech Challenge** teams. Scouts record what other robots can do, the whole team sees the notes instantly, and it keeps working at venues with bad or no Wi-Fi.

> Unofficial. Not affiliated with or endorsed by FIRST® or FTCScout.

## Features

- **Team workspaces with access codes.** Register your team, get a code like `ABCD-EFGH-JKLM`, share it with teammates. Only people with the code can open your data.
- **Sessions per competition.** Create a session for each event and keep all its teams and match notes inside.
- **Match scouting.** Pick a match and a robot, count tips, mark parking, defense and breakdowns with big buttons. Every scout saves a separate note, so nobody overwrites anyone.
- **Match predictions.** Win chance and expected score for every upcoming match, plus an honest count of how many winners were predicted correctly.
- **Team notes.** Driving style and skill, scoring types (Flower, Pollen, Nectar), autonomous, intake, scoring, endgame and comments.
- **FTCScout integration.** Find an event by city, name or code. Teams, schedule, results and rankings are added automatically.
- **Power.** One number per team: the points a robot usually adds to its alliance. OPR, an EPA-style rating and consistency are one tap away.
- **Alliance selection tools.** A drag-and-drop pick list, a comparison table and partner suggestions that favor teams strong where yours is weak.
- **2026 wrapped.** A team's season as an animated story at `#/wrapped/19163`; any slide can be shared as a story or a post. Lists the best events, finds a twin team abroad and shows it on a spinning globe, plays by itself, with music. Uses only FTCScout data, no sign-in.
- **Demo.** Try the app with made-up teams at `#/demo`, without signing in.
- **Field canvas.** Mark autonomous start points, driving paths and pickup zones directly on the field image.
- **PWA and offline mode.** Install it to the home screen. Everything you add offline are saved on the device and synced when the internet returns.
- **Light and dark themes** with a slowly drifting background.

## For scouts: quick start

1. Open the site. Choose **New team** to register (needs internet) or **Sign in with code** if your team already has one.
2. Save the access code and share it with your team. It cannot be recovered.
3. Tap **New session** and find your event. Teams and the schedule appear by themselves.
4. In **Matches**, tap **Scout this match**, choose a robot and record what it does.
5. In **Teams**, sort by Power and open a team to see its history, edit notes or draw on the field.
6. Before alliance selection, build your pick list in **Alliance**.
7. Before the event: open the site once with internet, then add it to your home screen (iPhone: Share → Add to Home Screen; Android: menu → Install app). It then works without a connection.

Offline, you can open sessions and scout matches or edit teams. FTCScout data is shown from the last download, so refresh it while you are online. Changes from different devices show up for everyone once those devices have been online.

## Access model and privacy

Data lives under `workspaces/{code}`. The code is 12 random characters (60 bits), and the rules do not allow listing workspaces, so data cannot be found without the code. It is a secret link, not a personal account: anyone with the code can read and change that team's data, and a lost code cannot be recovered. For stricter control, add Firebase Authentication.

The app has no ads or analytics. The server stores what you enter (Firebase Firestore). The browser stores your team codes, theme, an offline data copy and a cache of FTCScout responses.

## Tech

React 18 (via esm.sh) with `htm` templates, Tailwind CSS (CDN), Firebase Firestore 10 with offline persistence, a service worker for the app shell, and the public FTCScout REST API. No bundler, no npm.

```
docs/
  index.html, sw.js, manifest.webmanifest
  css/theme.css            colors, fonts, animated background
  img/                     backgrounds, field image, icons
  audio/                   recap music and page sounds
  js/
    firebase.js            your Firebase config
    workspace.js           access codes
    ftcscout.js            API client and cache
    store.js               session data: teams, match notes
    demo.js                made-up event for the demo
    wrapped.js             season recap: data and pony types
    wrappedArt.js          colours and 3D shapes (img/wrapped)
    wrappedCards.js        slides and story / post images
    wrappedSound.js        music and sound effects (audio/)
    wrappedGlobe.js        spinning globe for the twin team
    analytics.js           predictions, Power, OPR, EPA, suggestions
    components/            screens and tabs
```

## Limitations

- FTCScout responses are parsed defensively. If the API changes, some fields may be missing.
- Predictions use Power: OPR pulled towards the event average, because FTC teams play few qualification matches. With fewer than two matches per team they are marked “Low data”.
- EPA here is the app's own online rating inspired by Statbotics, not an official metric.
- Early in an event there are few matches, so analytics are rough.
- Early-season score breakdowns may be incomplete, so Auto / TeleOp / End columns can be absent.

## Credits

Match data from [FTCScout](https://ftcscout.org). Built on Firebase. City search by OpenStreetMap contributors, map outline from Natural Earth. Recap music: Jingle Bells (James Pierpont, 1857) in our arrangement, played with MuseScore_General (Frank Wen, Michael Cowgill, S. Christian Collins, MIT). Page sounds by Ben Burnes (CC0). FIRST® and FIRST® Tech Challenge are trademarks of their owners.

## License

# Pony Scouting Non-Commercial Scouting License

Copyright (c) 2026 squisdq (Islam Alizhan)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation, to use, copy, modify, and distribute the software, subject to the following conditions:

1. The software may only be used for non-commercial purposes, particularly scouting, analysis, and participation in FTC and other robotics competitions.
2. Commercial use, including selling, sublicensing, or incorporating the software into paid products or services, is strictly prohibited without prior written permission from the author.
3. Any redistribution, modification, or derivative work must retain the original copyright notice, this license, and proper attribution to the original author.
4. Any public use or distribution of modified versions must clearly acknowledge the original project and provide a link to its source repository.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND. THE AUTHOR SHALL NOT BE LIABLE FOR ANY CLAIM OR DAMAGES ARISING FROM ITS USE.
