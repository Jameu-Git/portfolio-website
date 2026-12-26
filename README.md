# Portfolio

The code behind my portfolio: a front page about my work, a second page listing every project, and private forms for editing both. It uses no framework and has no packages to install.

This is the public copy. My real site is built from a private repository with the same code. The projects here are real, while the portrait, contact details, education and research are samples.

![The front page: a portrait, name, menu and contact icons on the left, projects on the right, in dark teal with coral highlights and a soft light around the cursor](docs/front-page.webp)

## Features

- **Editing without code.** Text, projects, pictures and links are changed in forms, using [Pages CMS](https://pagescms.org). Each save is a commit to the repository.
- **Six color schemes.** One dropdown changes both pages, the portrait drawings, the light behind the portrait, the light around the cursor and the browser tab icon.
- **A portrait drawn five ways.** As you scroll, the browser redraws a single picture as halftone dots, outlines, sound waves, source code and a grid of numbers.
- **Careful builds.** Unsafe links and missing pictures are left out, and a damaged content file stops the build, so the last good version stays online.
- **Readable anywhere.** The text is plain HTML, so it works with JavaScript turned off. The pages also adapt to phones, print cleanly and drop the animations for visitors who prefer less motion.

![Six versions of the front page, each in its own color scheme and with the portrait drawn a different way](docs/color-schemes.webp)

*The six color schemes. Each one also shows a different way the portrait is drawn. The portrait here is a stand-in illustration.*

## How it works

`build.js` reads the content, fills in the page templates and writes finished pages to `public/`. It uses only what comes with Node.js.

| Path | What it holds |
|---|---|
| `content/` | Text, projects and the chosen color scheme, as JSON. The forms edit these files. |
| `uploads/` | Pictures and the resume. |
| `src/` | Page templates, styles, scripts and the color schemes. |
| `.pages.yml` | The editing forms. |
| `build.js` | Turns all of it into `public/`. |

Two details worth a look:

- **The cursor light has no rings.** A gradient this faint normally shows visible bands, because a screen has too few dark shades to fade through. `src/glow.js` draws the light once with fine grain, which hides them.
- **The entrance can't leave anything hidden.** It is written entirely in CSS, so the text still appears if a script fails to load.

## Run it

You need Node.js 20 or newer. Python is only used here as a simple local server.

```
git clone https://github.com/Jameu-Git/portfolio-website.git
cd portfolio-website
node build.js
python -m http.server 8000 --directory public
```

Then open http://localhost:8000. To see which details are still missing, build with `node build.js --draft`.

## Change it

| To change | Go to |
|---|---|
| Text, photo, links or resume | The **About you** form |
| Which projects are on the front page | The **Projects** form, "Show on the front page" |
| The link to the other projects | The **Projects** form, "Link under your projects" |
| Colors | The **Colors** form, or `src/schemes.json` to edit a scheme |
| Layout and spacing | `src/page.html`, `src/projects.html` and `src/style.css` |

## Credits

The layout is inspired by [Brittany Chiang's site](https://brittanychiang.com). The typefaces are [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/). The GitHub icon is from [Octicons](https://primer.style/octicons/), and the LinkedIn and email icons are from [Bootstrap Icons](https://icons.getbootstrap.com).
