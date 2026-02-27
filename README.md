# Dev Tools Panel

A Chrome extension that overlays real-time performance metrics on any webpage.

![Dev Tools Panel](icon.png)

## Metrics

| Metric | Description |
|---|---|
| FPS | Frames per second |
| Frame | Average frame render time |
| DCL | DOMContentLoaded time |
| Load | Full page load time |
| FCP | First Contentful Paint |
| LCP | Largest Contentful Paint |
| CLS | Cumulative Layout Shift |
| TTFB | Time to First Byte |
| INP | Interaction to Next Paint |
| Long Tasks | Count, Total Blocking Time, and max duration |
| DOM Nodes | Total number of elements on the page |
| Resources | Number of network requests |
| Heap | JavaScript memory usage |

## Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `dev-tools-extension` folder

## Usage

- The panel appears in the bottom-left corner of every page automatically
- Click the extension icon in the toolbar to open the popup
- Use **Hide Panel / Show Panel** to toggle visibility
- Use **Reset Metrics** to zero out CLS, INP, and Long Tasks accumulators
- A **Reset** button is also available directly on the panel

## Files

```
dev-tools-extension/
  manifest.json   Extension config
  content.js      Injects the panel and collects metrics
  content.css     Panel styles
  popup.html      Toolbar popup UI
  popup.js        Popup logic
  icon.png        Extension icon
```
