# qBittorrent Web UI theme - cjratliff.com [^1]
[^1]: Based on colorscheme from [cjratliff.com](https://cjratliff.com)

![Desktop, dark and light themes](github/qBittorrent-webui-theme-CJRatliff.com.jpg)

![Phone layout: torrent list, details and light theme](github/qBittorrent-webui-theme-CJRatliff.com-mobile.jpg)

## Installation
First, you need to download a copy of the latest release (or clone / download this repository for the latest).

- [ ] Under Tools->Preferences->WebUI enable Use alternative WebUI.
- [ ] Choose a location that points to `/path/to/qbittorrent-webui-cjratliff.com`
- [ ] Restart qBittorrent and refresh your browser for changes to take effect.
- [ ] *Optional* Add content-security-policy headers under Tools->Preferences->WebUI > Add custom HTTP headers

```
content-security-policy: default-src 'self'; style-src 'self' 'unsafe-inline' raw.githubusercontent.com use.fontawesome.com; img-src 'self' theme-park.dev raw.githubusercontent.com data:; script-src 'self' 'unsafe-inline'; object-src 'self'; form-action 'self'; frame-ancestors 'self'; font-src 'self' use.fontawesome.com;
```

![optional-installation-step1](github/qBittorrent-webui-theme-CJRatliff.com-optional-installation-step1.jpg)

You can also change these settings via the config file. The relevant entries are:

```
WebUI\AlternativeUIEnabled=true
WebUI\RootFolder=/path/to/qbittorrent-webui-cjratliff.com
```

## Styling
### Colors - Main
- ![#00d9ff](https://placehold.co/15x15/00d9ff/00d9ff.png) `Primary: #00d9ff`
- ![#ef596f](https://placehold.co/15x15/ef596f/ef596f.png) `Red: #ef596f`
- ![#be5046](https://placehold.co/15x15/be5046/be5046.png) `Orange: #be5046`
- ![#e5c07b](https://placehold.co/15x15/e5c07b/e5c07b.png) `Yellow: #e5c07b`
- ![#89ca78](https://placehold.co/15x15/89ca78/89ca78.png) `Green: #89ca78`
- ![#61afef](https://placehold.co/15x15/61afef/61afef.png) `Blue: #61afef`
- ![#d55fde](https://placehold.co/15x15/d55fde/d55fde.png) `Indigo: #d55fde`
- ![#ba5fde](https://placehold.co/15x15/ba5fde/ba5fde.png) `Violet: #ba5fde`

### Colors - Dark (Default)
- ![#202020](https://placehold.co/15x15/202020/202020.png) `Background: #202020`
- ![#242424](https://placehold.co/15x15/242424/242424.png) `Background-Alt: #242424`
- ![#4e4e4e](https://placehold.co/15x15/4e4e4e/4e4e4e.png) `Background-Alt2: #4e4e4e`
- ![#c2c2c2](https://placehold.co/15x15/c2c2c2/c2c2c2.png) `Text: #c2c2c2`
- ![#d3d3d3](https://placehold.co/15x15/d3d3d3/d3d3d3.png) `Text-Alt: #d3d3d3`
- ![#2F3437](https://placehold.co/15x15/2F3437/2F3437.png) `Line-Color: #2F3437`

### Colors - Light
- ![#202020](https://placehold.co/15x15/f0f0f0/f0f0f0.png) `Background: #f0f0f0`
- ![#242424](https://placehold.co/15x15/f5f5f5/f5f5f5.png) `Background-Alt: #f5f5f5`
- ![#4e4e4e](https://placehold.co/15x15/e0e0e0/e0e0e0.png) `Background-Alt2: #e0e0e0`
- ![#c2c2c2](https://placehold.co/15x15/333333/333333.png) `Text: #333333`
- ![#d3d3d3](https://placehold.co/15x15/555555/555555.png) `Text-Alt: #555555`
- ![#2F3437](https://placehold.co/15x15/d0d0d0/d0d0d0.png) `Line-Color: #d0d0d0`

### Fonts
    Google Sans


## Customizing
All styling for the theme is in `private/css/cjratliff.css` (the login page uses `public/css/cjratliff-login.css`). The other stylesheets are stock qBittorrent, so upstream updates do not collide with the theme.

The theme is dark unless **Light** is chosen under *Options > Behavior > Color scheme*. On screens up to 768px wide it switches to a phone layout: torrents become cards, with **Filters** and **Details** buttons, and a long press opens the context menu.

## Keeping up with upstream
This theme is based on the [qBittorrent WebUI](https://github.com/qbittorrent/qBittorrent/tree/master/src/webui). `upstream.json` records which upstream release it matches.

```
npm run upstream:check    # preview what a newer release would change
npm run upstream:update   # merge it, keeping the theme customizations
```

A weekly GitHub Actions workflow runs the update and opens a pull request (a draft if there are conflicts).
It needs *Settings > Actions > General > Allow GitHub Actions to create and approve pull requests*.


## Other
*The current releases are for qBittorrent versions 5.3.2 and higher
*For qBittorent < 5.x, please use [v1.4.0](https://github.com/Carve/qbittorrent-webui-cjratliff.com/releases/tag/v1.4.0)*
