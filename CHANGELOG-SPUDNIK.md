# Spudnik Changelog

Changes in the `spudnik-2.1.0` branch of [SpudnikEX/Prismedia](https://github.com/SpudnikEX/Prismedia), on top of upstream Prismedia **2.1.0** (commit `d539dfa`). Upstream's own history stays in `CHANGELOG.md`.

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- **Bulk edit studio, people and tags.** Select items in any grid (season episodes, Files folder contents, Videos and more) and choose **Edit studio, people & tags…** to set a studio and add or replace people and tags on all of them at once.
- **Related studios and related people.** Studio and person pages have a Related section at the bottom that lists linked studios or people. Add or remove them in edit mode with the **Related studios** / **Related people** picker under External IDs; the page's normal Save and Cancel apply to it. Links are two-way: linking A to B also shows A on B's page, and removing the link from either page removes it from both. The section is hidden when nothing is linked. Related links don't count toward the content totals shown on cards.
- **Favorite and Organized badges on cards.** Cards show a pink heart for favorites and a green check for organized items, stacked under the NSFW flame in the top-right corner. Only the flags that are set appear.

### Changed

- **Studio cards are square** (previously a wide 21:9 rectangle) on the Studios page, studio pages, video pages and most Identify previews.
- **Studio cards use the same dark background as other cards** instead of the gold one, with an even 0.5rem border around the logo.
- **Card images show the whole picture** instead of being cropped to fill the card. Any leftover space shows the card's dark background. This applies to every card in the app: videos, images, galleries, people, appearances and so on.

### Fixed

- **Studio, people and tags didn't show in the Images viewer's Details panel.** They saved correctly but the panel never loaded them; it now shows them like the image's own page does.
- **Book chapters and volumes couldn't be rated, favorited or marked organized.** Their pages now handle the rating stars and the favorite and organized buttons, like the book page does.
- **The Files page jumped back to the whole library** a few seconds after opening a subfolder. A slow, older folder request could finish last and replace the folder you were looking at. Clicking a folder also no longer loads its details twice.
- **Fullscreen video in Firefox** (desktop and Android) now fills the whole screen instead of stopping short of the bottom. Firefox ignored the fullscreen styles because the standard and `-webkit-` selectors shared one rule. Also submitted upstream as a pull request.
- **Studio logos were tiny** inside their cards because of oversized padding.
- **The Cast picker dropdown was cut off** at the bottom of the edit page. Detail pages no longer clip dropdowns and popups at the bottom edge.
- **Clicking a related studio or person** changed the address but kept showing the previous page. Studio and person pages now reload when the address changes.
- **Typing in a video's description** triggered player shortcuts: Space played or paused the video, F went fullscreen, and so on. Shortcuts now pause while you type in rich-text editors and dropdowns.
- **Lists came back blank after pressing Back** when you had been on page 2 or later. The list now loads forward until the page you return to has items.

### Build

- The **Publish Channel Image** workflow publishes to `ghcr.io/spudnikex/prismedia` instead of upstream's registry. Run it from the `spudnik-2.1.0` branch with the `release` channel.
- The upstream **Build Dev Image** workflow is disabled in this fork, because it can only publish to upstream's registry.
