# Ark Intelligence

A browser music player from [Ark Intelligence](https://arkintelligence.in/). Pick a playlist and take a 1990s road trip through Bombay, Goa, Munnar, Jaisalmer and Ladakh.

Open the scenery menu below the logo to choose a location, dawn, day, dusk or night, and clear skies, mist, rain or a storm. Picking a setting switches the trip to Manual. Select Auto to continue from your current view. Stops last 30 to 45 seconds and a full trip takes 15 minutes and 22 seconds.

The coach, curved road, passing traffic, buildings and roadside vegetation share one Three.js scene. A tracking camera follows the coach through bends. Rain adds reflections of the passing vehicles and streetlights. The distant skyline and sky use local panoramic textures.

Use a browser with WebGL 2 and hardware acceleration for the full 3D drive. Browsers without WebGL 2 use a lighter canvas animation. The player respects your system's reduced motion preference.

## Run locally

Install [Node.js 24](https://nodejs.org/) with npm and [Git](https://git-scm.com/). Then run these commands in a terminal.

```sh
git clone https://github.com/arkintelligence/ark-busmusic.git
cd ark-busmusic
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and press **Play**. If that port is busy, use the address Vite prints in the terminal.

YouTube serves the music and track artwork, so playback needs an internet connection. No API key or environment file is required.

## Production

Build on your development machine to keep the server small.

```sh
npm run build
npm run preview
```

Check the build at [http://localhost:4173](http://localhost:4173). For deployment, upload **only the contents of `dist/client/`** to the web root of a static host. The server needs neither Node.js nor `node_modules`.

Serve the site over HTTPS and route unknown page paths to `/index.html` so playlist links work on reload. For example, in an Nginx server block use the following rule.

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

## Keyboard controls

| Key | Action |
| --- | --- |
| Space | Play or pause |
| N / P | Next song / restart or previous song |
| Left / Right | Seek five seconds |
| Q | Open or close the queue |
| T | Open the ticket |
| H | Sound the horn |
| ? | Show keyboard shortcuts |

## Contact

[arkintelligence.in](https://arkintelligence.in/) · [Instagram @arkintelligence_](https://www.instagram.com/arkintelligence_/)

Floor 403, Asopalav Avenue, Nana Mava Main Rd, behind Mahatma Gandhi School, Satyam Park, Shastri Nagar, Rajkot, Gujarat 360005

## Credits

The player design, cat animations, control graphics and horn sounds come from [Bus Driver](https://busdriver.wtf/). Font licenses are included in [public/fonts](public/fonts/).
