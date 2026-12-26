# Zenified Start Page

A lightweight Firefox/Zen Browser new-tab extension with NO framework, build step, analytics, or remote code.

**Requires Firefox 142 or up.**

## 2.0 · Astra

![Astra with the rotating planet Zephyr, a weekly planner, a focus timer and soundscapes](docs/screenshots/astra-home.jpg)

**Upgrading?** Select **Customize → Layout → Astra** to try the workspace. Saved layouts stay in place. If you have a landscape or photo, select its name at the lower left and choose **Zephyr**.

Drag the planet to spin it, or focus it and use the arrow keys. Select its name to switch between three planet colors, three illustrated landscapes and a photo from your device. The sky respects reduced motion. You can also disable rotation and shooting stars in the scene picker.

### Workspaces and saved tabs

Start with Home, Work or Study. Use **+** to create a workspace and click its active name to manage it. Each workspace has its own shortcuts, tasks, note, scene and tab collections. Up to eight workspaces can coexist. New tabs start in the last workspace you chose. Switching one tab leaves other open tabs on their own workspaces.

**Saved tabs** stores a group of selected links from your shortcuts or the current Firefox window. Review the selection and name it before saving. Open one link or restore the collection in background tabs. Saving leaves your original tabs open. Each workspace can hold 12 collections of up to 50 links.

### Plan and focus

- Select a day, type a task and press Enter. Click the task to edit or reschedule it. **Tasks** lists the entire workspace.
- Press the play icon beside a task to start a timed session in Quiet view. To choose the duration first, select 15, 25 or 50 minutes in **Focus**. The timer is shared across tabs.
- Click the clock ring or the four corners in the header to enter Quiet view. Click anywhere or press Esc to leave. The chart icon in **Focus** shows completed minutes over the last seven days.
- Play **Soundscapes** and use the sliders to blend rain, waves and a fireplace. Playback is local to this tab. The three audio loops and all scene assets ship with the extension.
- Use **Edit widgets** to reorder or hide the planner, timer and sound player.

| Study workspace | Quiet view |
| --- | --- |
| ![Study workspace with the Ember planet](docs/screenshots/astra-tasks.jpg) | ![Countdown for a reading task above Zephyr](docs/screenshots/astra-quiet.jpg) |

### Keyboard launcher

Press **Ctrl/Cmd+K** while the page has focus or click the command icon. Search across workspaces for a task, link, saved page, scene or action. Use ↑ and ↓ to select and Enter to run. The same menu lets you turn typed text into a task for the selected date. Use **/** for web search.

## Classic layouts and themes

Choose a style, then make it yours with independent primary and secondary colors. Prism and Dawn below use the same teal-and-rose palette, with different typography, shapes, and surfaces.

| Prism · bold geometry | Dawn · paper journal |
| --- | --- |
| [![Prism with a bold clock, angular controls, and offset shadows](docs/screenshots/theme-prism.jpg)](docs/screenshots/theme-prism.jpg) | [![Dawn with a serif clock, fine rules, and lined notes](docs/screenshots/theme-dawn.jpg)](docs/screenshots/theme-dawn.jpg) |

| Ultraviolet · neon outlines | Material 3 · cookies |
| --- | --- |
| [![Ultraviolet with teal neon frames and gold secondary accents](docs/screenshots/theme-ultraviolet.jpg)](docs/screenshots/theme-ultraviolet.jpg) | [![Material 3 with rounded tonal panels and floating cookies](docs/screenshots/material-cookies.jpg)](docs/screenshots/material-cookies.jpg) |

Switch on **Theme flourishes** for a little extra joy: every style gets its own scene, from drifting Sakura petals and Material cookies to glowing Redline light trails and a neon Ultraviolet horizon. The toggle saves locally, and reduced-motion preferences turn animations into still decorations.

| Sakura · drifting petals | Customize · your colors and flourishes |
| --- | --- |
| [![Sakura with petal-shaped controls and drifting teal and rose petals](docs/screenshots/sakura-flourishes.jpg)](docs/screenshots/sakura-flourishes.jpg) | [![Customize drawer showing the Theme flourishes switch and independent color picker](docs/screenshots/flourishes-toggle.jpg)](docs/screenshots/flourishes-toggle.jpg) |

Click any screenshot to see it at full size.

## Features

- Active Zen/Firefox theme palette detection with a system-color fallback
- Auto, Prism, Still, Material 3, Material Elevated, Nocturne, AMOLED, Aurora, Dawn, Slate, Sakura, Ultraviolet, Blueprint, Porcelain, Ember, Terminal, and Redline styles
- Independent primary and secondary colors with a gradient picker, light/dark appearance, and reset to each style's original palette
- Optional theme flourishes with a scene for every style: Sakura petals, Material shapes, Nocturne moonlight, Aurora curtains, Ultraviolet's neon horizon, Ember sparks, Terminal rain, Redline light trails, and more
- Astra, Centered, Editorial, Compact, Dashboard, Sidebar, and Panorama page layouts
- Your own background picture with shade, blur, and position controls, saved only in this browser
- Editable, draggable shortcuts with direct-from-site favicons and an optional large add tile
- Searchable Firefox bookmarks drawer
- Ranked local suggestions from bookmarks and browser history
- 12/24-hour clock, focus timer, and locally saved quick note
- Type anywhere to search, plus keyboard shortcuts (`/`, `Ctrl/Cmd+K`, `Alt+B`, and `Esc`)
- New-tab and homepage overrides so the dashboard opens in new windows and normal browser startups

## How to install

1. Download the latest signed version from the [Releases page](https://github.com/Kexfff/zenified-start-page/releases).
2. Add to your Firefox installation
3. Be happy


## Privacy

**Save current window** asks for the optional Firefox `tabs` permission. You can decline and still save shortcuts. The picker excludes private tabs, internal browser pages and URLs with embedded credentials. Selected page titles and URLs, including query strings, stay in local extension storage. Focus history retains the last 180 completed sessions, including their task names.

The extension does not collect or transmit data for analytics or external processing. Shortcuts, preferences, tasks, notes, timer state, and background pictures use Firefox extension storage. Background pictures are resized locally and never uploaded to a server. Bookmark and history access is used locally for the bookmarks drawer and search suggestions; those records never leave the browser. The five default shortcuts use bundled icons. Other favicons come directly from the shortcut’s own HTTPS site. Search text is sent only to the selected search provider after submission.

## Personalize your page

Open **Customize** in the top right to choose a layout or background picture. Dashboard pairs shortcuts with stacked tools; Sidebar puts the clock and tools beside your shortcuts; Panorama leaves more space above the page for your wallpaper. Every layout adapts to smaller screens.

In **Theme style**, choose shapes, typography and atmosphere. **Prism** uses bold geometry and offset shadows; **Still** uses open surfaces and fine rules. **Material 3** has tonal pills, while **Material Elevated** has raised panels. **Dawn** resembles a paper journal with ruled notes, **Blueprint** has technical frames, **Ultraviolet** has neon outlines, **Porcelain** has embossed surfaces, and **Redline** has slanted racing details. Style cards describe each treatment. Material Elevated keeps the saved settings and default palette of the former Material 3 Dark style.

In **Your colors**, choose **Primary** or **Secondary**, then use the gradient and hue slider to make your palette. You can also enter a three or six digit hex color and choose light or dark appearance. Primary colors the search action and main accents; secondary colors the Focus button, timer progress, and note accents. Button text adjusts for contrast. Colors preview instantly and save locally. Tinted surfaces, glows, accents and readable text shades are generated from your choices. Your colors stay the same when switching styles, including Auto, and also work with background pictures.

**Reset colors** restores the selected style's original palette without changing its style, layout, notes, shortcuts or photo. For Auto, reset returns to the active Zen / Firefox palette or system appearance. The gradient supports mouse and touch; left/right arrows adjust saturation, up/down arrows adjust brightness, and Shift makes larger steps. The hue slider and all other controls also support the keyboard.

Switch on **Theme flourishes** under Theme style for little decorations that follow your chosen style. Sakura gets drifting petals and both Material styles get Material 3 cookie, clover and flower shapes. Nocturne has a crescent moon and shooting stars, AMOLED a pinpoint starfield, Aurora rippling northern lights, Dawn morning rays, Ultraviolet a glowing synthwave floor, Blueprint drafting marks, Porcelain glazed beads, Ember rising sparks, Terminal console rain, and Redline glowing stripes with racing light trails. Auto, Prism, Still and Slate get soft light orbs, tumbling shapes, ripples, and a dot grid with passing signals. Flourishes start off, save locally, follow your colors, and sit behind the controls. They use local vector artwork and CSS motion, pause in hidden tabs, and become still ornaments when the system requests reduced motion.

Choose a JPG, PNG, WebP, GIF, or AVIF picture up to 15 MB. It is saved as a still JPEG, resized to at most 2560 pixels on its longest side. Use **Photo shade** for readability, **Blur** to soften busy pictures, and **Picture position** to choose which part stays visible. Picture mode uses light text and translucent controls so the photo stays visible with every theme. **Remove** restores the selected theme's background.

## Local development and checks

Open `newtab.html` for a local preview with separate browser storage. To test browser themes, history and bookmarks, open `about:debugging` in Firefox, choose **This Firefox → Load Temporary Add-on**, and select `manifest.json`.

Run `node --test tests/*.test.cjs` for the regression checks. They cover layout migration, workspace isolation, tab filtering, task planning, focus history, scene switching, cross-tab timer updates, picture resizing and validation, preference migration, saving/loading/removing pictures and colors in simulated Firefox and preview storage, save failures, and text contrast for extreme color combinations.

## Package for submission

Run `python3 scripts/package.py` to create `dist/zenified-start-page-2.0.0.zip`. The ZIP contains the manifest at its root, HTML, CSS, JavaScript, scene artwork, audio loops, icons, and license. Development files, screenshots, tests, and credentials are excluded. Generated archives are ignored by Git.

Upload the ZIP as a new version of the existing add-on on Mozilla Add-ons. The package contains readable source with no build step, minification, or third-party libraries. Mozilla signs the submitted extension before it can be installed normally in Firefox.
