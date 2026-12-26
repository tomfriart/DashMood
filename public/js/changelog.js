export const CHANGELOG = [
 {
  "ver": "2.4.0",
  "date": "2026-12-26",
  "items": [
   "Added: drop or paste a link in edit mode to create an item",
   "Changed: only the selected tab shows its edit buttons, and delete buttons have more space around them",
   "Added: setting to hide the public IP and stop asking the outside service for it",
   "Added: can be put on a phone's home screen with the DashMood icon"
  ]
 },
 {
  "ver": "2.3.0",
  "date": "2026-12-26",
  "items": [
   "Added: DashMood logo, used as the default header logo, browser-tab icon and Unraid icon",
   "Changed: dashboards still showing the old robot default now show the new logo"
  ]
 },
 {
  "ver": "2.2.2",
  "date": "2026-12-26",
  "items": [
   "Changed: the Unraid background is 10% darker so items stand out more"
  ]
 },
 {
  "ver": "2.2.1",
  "date": "2026-12-26",
  "items": [
   "Fixed: long item names no longer widen their column, on hover or otherwise",
   "Changed: the Unraid banner is 15% darker",
   "Changed: images and releases carry version numbers instead of commit hashes"
  ]
 },
 {
  "ver": "2.2.0",
  "date": "2026-12-26",
  "items": [
   "Added: Unraid colour preset"
  ]
 },
 {
  "ver": "2.1.0",
  "date": "2026-12-26",
  "items": [
   "Added: Material 3 Expressive UI skin, with colours derived from the selected gradient"
  ]
 },
 {
  "ver": "2.0.0",
  "date": "2026-12-26",
  "items": [
   "Rewritten as DashMood: Node.js server and Docker image replace PHP and Apache",
   "Added: optional local URL (ip:port) per item; right-click or long-press to open it",
   "Added: Unraid template",
   "Changed: the server now requires the password for every change",
   "Fixed: the password hash is no longer sent to the browser",
   "Fixed: status checks only contact saved items and follow URL edits",
   "Fixed: script injection through item URLs, imported files and uploaded SVG images",
   "Fixed: imported items can no longer end up with duplicate IDs",
   "Fixed: a second open window can no longer silently overwrite newer changes",
   "Fixed: Enter in the note or tag field no longer closes the item dialog"
  ]
 },
 {
  "ver": "1.19.5",
  "date": "2026-06-06",
  "items": [
   "Feature: column icon picker modal — click ▾ next to a column icon in edit mode to choose from emoji, symbols, or SVG icons",
   "Feature: column icon input now shows an SVG icon when svg: prefix is stored — matches tab icon rendering",
   "Fix: static HTML export now renders SVG column icons instead of showing raw svg:key text"
  ]
 },
 {
  "ver": "1.19.4",
  "date": "2026-06-06",
  "items": [
   "Feature: column icons are now editable in edit mode — a small icon input appears in the column header alongside the title input"
  ]
 },
 {
  "ver": "1.19.3",
  "date": "2026-06-06",
  "items": [
   "Fix: tag manager Rename/Delete buttons now work for tags containing apostrophes — added jsSafe() helper for JS onclick escaping",
   "Fix: addTab() now includes colCount:4 in the new tab object — saved JSON no longer needs migrateData() to patch it on reload",
   "Fix: renameTag() now lowercases the new name — consistent with commitTag() which always creates lowercase tags",
   "Fix: verify-password.php now sends Cache-Control: no-store — consistent with all other PHP endpoints"
  ]
 },
 {
  "ver": "1.19.2",
  "date": "2026-06-06",
  "items": [
   "Security: save.php?load=1 now requires X-Requested-With: XMLHttpRequest — blocks direct URL scraping of dashboard JSON",
   "Fix: static HTML export now includes column icons — matches the live dashboard column headers",
   "Fix: import replace mode now pushes to undo stack before overwriting — Ctrl+Z can restore if replace was accidental",
   "Refactor: removed dead functions onUrlChange() (empty stub) and allItemsFlat() (superseded by Map-based search in v1.19.0)"
  ]
 },
 {
  "ver": "1.19.1",
  "date": "2026-06-06",
  "items": [
   "Security: upload.php X-Requested-With check now enforced in JS — all three upload/delete fetch calls send the required header",
   "Security: images.php and ping.php now require X-Requested-With: XMLHttpRequest — prevents unauthenticated image listing and SSRF proxy use",
   "Security: Apache AllowOverride Limit added to VirtualHost config — .htaccess <Files> rules now active, data.json blocked from direct access",
   "Fix: renderMd() link URLs sanitised — only http/https/mailto schemes allowed, javascript: and others replaced with #",
   "Fix: column icons (stored in col.icon since v1.0) now rendered in column headers",
   "Fix: migrateData() now sets default col.icon = ≡ for columns that lack one",
   "Refactor: syncDisplayBtns() dead code removed — toggle-compact-btn / toggle-solid-btn blocks queried non-existent elements"
  ]
 },
 {
  "ver": "1.19.0",
  "date": "2026-05-28",
  "items": [
   "Security: password now stored as bcrypt hash in data.json — verified server-side via verify-password.php",
   "Security: CSRF guard added to save.php — rejects cross-origin POST requests",
   "Security: status ping now proxied through ping.php — accurate up/down vs just network-reachable",
   "Feature: undo history expanded to 5-entry circular buffer — Ctrl+Z steps back through multiple deletions",
   "Feature: save-on-close via sendBeacon — edits no longer lost if tab closes before debounce fires",
   "Fix: renderMd() rewritten with line-by-line block processing — headings and lists no longer wrapped in <p> tags",
   "Perf: onSearch() debounced 150ms and skips re-render when query unchanged",
   "Refactor: split into dashboard.css + dashboard.js + index.html — easier to navigate",
   "Refactor: modal inline styles converted to CSS classes (modal-flex, modal-head, modal-body-scroll, modal-foot, ep-tab-btn, tag-mgr-row)",
   "Fix: images.php allowed extension list synced with upload.php (avif, tiff, heic, heif, jfif, apng added)"
  ]
 },
 {
  "ver": "1.18.9",
  "date": "2026-03-19",
  "items": [
   "Fixed: static export icon2html now handles svg: prefix — SVG card icons render correctly in exported HTML",
   "Fixed: static export :root now includes --card-bg variable so custom card background carries over",
   "Fixed: static export .card uses background:var(--card-bg,var(--surface)) matching live dashboard",
   "Fixed: static export .card-icon svg rule added so SVG strokes render correctly in exported cards"
  ]
 },
 {
  "ver": "1.18.8",
  "date": "2026-03-19",
  "items": [
   "Fixed: static HTML export now renders SVG tab icons correctly instead of showing raw \"svg:name\" text",
   "Fixed: icon rendering in static export uses inline SVG markup from SVG_ICONS for svg: prefixed icons",
   "Fixed: added .tab-btn svg{stroke:currentColor;fill:none} CSS rule to static export stylesheet"
  ]
 },
 {
  "ver": "1.18.7",
  "date": "2026-03-13",
  "items": [
   "Search results now grouped by tab — each tab shown as a section with header, icon, and result count",
   "Within each tab section, results are further grouped by column with a column title divider",
   "Search results use a proper multi-column grid (auto-fill minmax 260px) per tab section",
   "Tags shown on search result cards (respects Hide tags setting)",
   "Hide tags toggle added to Settings → General — hides all tag pills from item cards",
   "body.hide-tags CSS class persisted to data.hideTags, applied on load"
  ]
 },
 {
  "ver": "1.18.6",
  "date": "2026-03-13",
  "items": [
   "Fixed: SVG tab icons now visible in all contexts — nav, search breadcrumb, icon picker grids",
   "Fixed: _tabIconHTML now accepts explicit color param; defaults to currentColor",
   "Fixed: search overlay breadcrumb renders SVG icons instead of showing raw \"svg:name\" text",
   "Fixed: icon picker grids set color:var(--text) so SVG strokes are visible",
   "Fixed: tab-icon-display span sets color:inherit so SVG inherits tab link color correctly"
  ]
 },
 {
  "ver": "1.18.5",
  "date": "2026-03-13",
  "items": [
   "Removed scrollable columns (col-scroll-wrap) — columns grow naturally with content again",
   "Removed Display options block from Theme modal — Compact/Solid toggles remain in Settings → General only",
   "Restored card width to v1.16.2 style — card-list back to simple flex column with no padding hacks",
   "col-wrap overflow:visible removed; card translateX(3px) hover works within natural 24px column gap"
  ]
 },
 {
  "ver": "1.18.4",
  "date": "2026-03-13",
  "items": [
   "Item card background color picker in Theme modal — sets --card-bg CSS variable, persisted to data.cardBg",
   "Reset button reverts card background to default surface color",
   "Card background saved/restored on applyGradient, closeGradientModal, and page load",
   "Fixed: attempted proper col-scroll-wrap wrapper to fix translateX clipping (superseded in v1.18.5)"
  ]
 },
 {
  "ver": "1.18.3",
  "date": "2026-03-13",
  "items": [
   "Attempted overflow-x:clip fix for card hover translateX clipping (superseded in v1.18.4)",
   "Re-added translateX(3px) card hover animation after it was removed in v1.18.2"
  ]
 },
 {
  "ver": "1.18.2",
  "date": "2026-03-13",
  "items": [
   "Duplicate tab button changed to green (matching card-dupe button color)",
   "Column count button ⊞ changed to violet/purple for visual distinction",
   "Item accent palette editor in Theme modal — add/remove/edit colors, saved to data.accentPalette",
   "Settings modal tags pane is scrollable (max-height 340px) to handle many tags",
   "Temporarily removed translateX(3px) hover (restored in v1.18.3)"
  ]
 },
 {
  "ver": "1.18.1",
  "date": "2026-03-13",
  "items": [
   "Fixed: card hover no longer clips on the right side — removed translateX(3px), glow box-shadow retained",
   "Settings modal: Password change, Tag manager, and Status interval moved into a tabbed ⚙ Settings modal",
   "In edit mode the nav now shows \"⚙ Settings\" button (amber) instead of \"🔑 Password\"",
   "Tags tab in Settings: rename and delete tags globally across all items",
   "General tab in Settings: status check interval selector + compact/solid header toggles",
   "Password tab in Settings: change password with inline success feedback",
   "Edit banner cleaned up: Tags button removed (now in Settings)",
   "Status interval control removed from theme modal (consolidated into Settings)"
  ]
 },
 {
  "ver": "1.18.0",
  "date": "2026-03-13",
  "items": [
   "Theme modal is now scrollable (flex column, pinned footer buttons)",
   "Global search: results now span all tabs, shown in a flat overlay grid with tab › column breadcrumb; clears on tab switch",
   "Nav overflow: fade gradient + ‹ › scroll arrows appear when tabs overflow; rechecks on window resize",
   "Mobile: swipe left/right on main grid to switch tabs; nav uses touch momentum scrolling with hidden scrollbar",
   "Column max-height (72vh) with thin scrollbar in view mode; removed in edit mode so drag-and-drop still works",
   "Markdown note preview: Edit / Preview tabs in item modal — **bold**, *italic*, `code`, [links](url), # headings, - lists",
   "SVG tab icons: 20 Lucide-style icons (terminal, server, cloud, database…) alongside emoji in tab icon modal",
   "Undo: deleting a tab, column, or item shows a 5-second toast with ↩ Undo; Ctrl+Z / Cmd+Z also triggers undo",
   "Status check interval: dropdown in Theme modal (10 s → 5 min); restarts all timers immediately on change",
   "Keyboard shortcut: E toggles edit mode when not focused on an input field"
  ]
 },
 {
  "ver": "1.17.3",
  "date": "2026-03-13",
  "items": [
   "UI skins: Windows 11 and macOS options in the Theme modal — reskin nav, cards, modals, fonts and hover effects",
   "Win11 skin: Segoe UI Variable font, flat #1f1f1f surfaces, #0078d4 blue accent, squared corners, subtle hover borders",
   "macOS skin: SF Pro / system font, frosted glass cards with backdrop-filter, #0071e3 accent, larger radii, inset gloss highlights",
   "Skin selection persisted to data.json and restored on load",
   "UI skin picker shows visual mini-previews with active highlight ring",
   "Skins are independent of gradient presets — mix any colour theme with any skin"
  ]
 },
 {
  "ver": "1.17.0",
  "date": "2026-03-13",
  "items": [
   "Inline tab rename: clicking ✎ now replaces the label with an input field — no more browser prompt()",
   "Duplicate tab: new ⧉ (amber) button in tab edit row — clones tab, columns and all items, inserts it next to the original",
   "Compact card mode: toggle in Theme modal — hides description and tags, reduces card height for denser layouts",
   "Solid header: toggle in Theme modal — switches header from gradient glass to flat bg colour",
   "Display options (compact, solid header) persisted to data.json and restored on load",
   "Save indicator: now shows ↑ Saving… (pulsing) before ✓ Saved, and removes animation on error",
   "Import: added Merge vs Replace all mode selector. Replace all auto-downloads a timestamped backup first",
   "Tag Manager: 🏷 Tags button in edit banner opens a modal listing every tag with item count, rename and delete globally",
   "Status indicator legend: Up / Down / Checking dots shown in edit banner for reference"
  ]
 },
 {
  "ver": "1.16.2",
  "date": "2026-03-13",
  "items": [
   "Fixed: Export panel now shows Download .json and Copy buttons immediately on open (export-preview was incorrectly hidden)",
   "Added: Logo modal shows a preview strip of the selected image with filename and a clear (✕) button",
   "Changed: picking an emoji clears the image selection preview; picking an image clears the emoji selection"
  ]
 },
 {
  "ver": "1.16.1",
  "date": "2026-03-13",
  "items": [
   "Fixed: Export tab now has a proper \"⬇ Download .json\" button alongside Copy, matching the Static panel style",
   "Fixed: \"Browse images/\" label corrected to \"Browse images\"",
   "Fixed: All tab edit-row buttons (icon, label, ✎, ⊞, ✕) are now the same fixed 26×26px size"
  ]
 },
 {
  "ver": "1.16.0",
  "date": "2026-03-13",
  "items": [
   "Added: Export panel now has per-tab checkboxes like the Static panel — select any combination of tabs to export",
   "Changed: move-col-btn (↗ on columns) now uses amber color matching card-move on items",
   "Changed: rename tab button (✎) is now blue; column count button (⊞) is now green",
   "Changed: logo modal no longer has a free-text input — only emoji picker and image browser allowed",
   "Changed: IMAGE_EXTS expanded to include avif, tiff, heic, heif, jfif, apng and more",
   "Changed: upload.php allowed_ext list updated to match expanded image types"
  ]
 },
 {
  "ver": "1.15.4",
  "date": "2026-03-13",
  "items": [
   "Fixed: \"Add item\" ghost row now always appears directly below the last card — moved inside card-list",
   "Fixed: empty tab in edit mode shows a single clickable ghost that opens the Add Column modal; separate ghost-col hidden when tab is empty",
   "Fixed: empty tab message is context-aware — edit: \"Add a column to get started.\", view: \"This tab is empty.\""
  ]
 },
 {
  "ver": "1.15.3",
  "date": "2026-03-13",
  "items": [
   "Fixed: \"Add item\" ghost row now always appears directly below the last card — moved inside card-list",
   "Fixed: \"Add column\" ghost now appears before the empty-tab message, not after",
   "Fixed: empty tab message no longer says \"activate Edit\" when already in edit mode — shows \"Add a column to get started.\" in edit mode, \"This tab is empty.\" in view mode"
  ]
 },
 {
  "ver": "1.15.2",
  "date": "2026-03-13",
  "items": [
   "Fixed: confirmation popup no longer appears behind the logo/image browser modal (z-index raised to 300)"
  ]
 },
 {
  "ver": "1.15.1",
  "date": "2026-03-13",
  "items": [
   "Added: delete button (✕) on each image tile in both the logo browser and item icon browser — hover to reveal",
   "Added: delete goes through the confirmation popup before removing the file from images/",
   "Changed: upload.php now handles action=delete to remove files server-side"
  ]
 },
 {
  "ver": "1.15.0",
  "date": "2026-03-13",
  "items": [
   "Added: image upload in the logo browser — ⬆ Upload button with filename rename, matching the item icon browser",
   "Changed: after upload the logo browser grid refreshes automatically"
  ]
 },
 {
  "ver": "1.14.9",
  "date": "2026-03-13",
  "items": [
   "Changed: card action buttons in edit mode are less translucent (opacity .35 → .55 on hover) for better visibility"
  ]
 },
 {
  "ver": "1.14.8",
  "date": "2026-03-13",
  "items": [
   "Changed: \"Add item\" moved from column header button to a dashed ghost row below the last item, matching the style of the \"Add column\" ghost",
   "Removed: ＋ button from column header in edit mode"
  ]
 },
 {
  "ver": "1.14.7",
  "date": "2026-03-13",
  "items": [
   "Fixed: column name input is now selectable/editable in edit mode — draggable was set on the whole column wrapper, preventing text selection",
   "Changed: column drag is now initiated only via the ⠿ drag handle, not the entire column"
  ]
 },
 {
  "ver": "1.14.6",
  "date": "2026-03-12",
  "items": [
   "Added: confirmation popup before deleting a tab, column, or item — shows name and item count",
   "Added: logo/header icon can now be set to an image from images/ — 📁 Browse button in the Logo modal",
   "Changed: image logo is used as browser tab favicon when set",
   "Added: static export embeds the image logo (base64) into both the header and favicon when applicable"
  ]
 },
 {
  "ver": "1.14.5",
  "date": "2026-03-12",
  "items": [
   "Changed: edit item popup now has a max height (min of 680px or 90vh) and scrolls its content",
   "Changed: title and Save/Cancel buttons stay fixed outside the scroll area"
  ]
 },
 {
  "ver": "1.14.4",
  "date": "2026-03-12",
  "items": [
   "Removed: note button (👁/✏️) no longer appears on cards in edit mode",
   "Added: Note field added to the edit item popup — edit notes directly in the modal",
   "Changed: notes saved via the modal are reflected immediately (note dot updates on close)"
  ]
 },
 {
  "ver": "1.14.3",
  "date": "2026-03-12",
  "items": [
   "Fixed: note button (👁/✏️) no longer overlaps the edit action buttons when hovering a card in edit mode",
   "Added: static export now shows a tab selector — choose all or individual tabs to include",
   "Added: static export hides the tab bar when only a single tab is exported"
  ]
 },
 {
  "ver": "1.14.2",
  "date": "2026-03-12",
  "items": [
   "Changed: browser tab title separator changed from · (middle dot) to • (bullet) for better visibility"
  ]
 },
 {
  "ver": "1.14.1",
  "date": "2026-03-12",
  "items": [
   "Fixed: static export search bar moved into header, matching live app position",
   "Changed: static export search is now toggleable via the 🔍 button (hidden by default)",
   "Removed: footer/version line from static export",
   "Reverted: browser tab favicon back to original (no bold/stroke changes)"
  ]
 },
 {
  "ver": "1.14.0",
  "date": "2026-03-12",
  "items": [
   "Changed: browser tab favicon emoji is now rendered bolder/thicker using font-weight 900 and SVG stroke",
   "Improved: static HTML export now uses full CSS variables and card/column styles matching the live app",
   "Added: static export includes working search bar — filters cards across name, desc and tags",
   "Added: static export supports collapsible columns — collapse state from live app is preserved",
   "Added: static export includes a footer showing the DashMood version it was exported from"
  ]
 },
 {
  "ver": "1.13.7",
  "date": "2026-03-12",
  "items": [
   "Changed: view note button (👁) is now inline inside the card rather than an absolute overlay",
   "Changed: note button uses neutral muted styling instead of theme accent color",
   "Changed: mobile note button is now always visible inline (no longer a full-width bar below the card)"
  ]
 },
 {
  "ver": "1.13.6",
  "date": "2026-03-12",
  "items": [
   "Fixed: tag search scope toggles (Name/Desc/Tags) now hidden on mobile via CSS"
  ]
 },
 {
  "ver": "1.13.5",
  "date": "2026-03-12",
  "items": [
   "Fixed: notes popup now opens directly under the card it belongs to, matching the card width exactly",
   "Fixed: popup position now compensates for body zoom:1.08 — getBoundingClientRect coords are divided by zoom before applying to fixed positioning",
   "Fixed: unnecessary vertical scrollbar caused by body min-height:100vh being scaled up by zoom — changed to min-height:100% with html{height:100%}"
  ]
 },
 {
  "ver": "1.13.4",
  "date": "2026-03-12",
  "items": [
   "Fixed: all remaining invalid escape sequences in buildStaticHTML — root cause was backslash-quote inside double-quoted JS strings, which is illegal in strict parsers",
   "Fixed: rewritten to use only single-quoted JS strings throughout, so HTML attribute double quotes need no escaping at all",
   "Fixed: script block in static output uses two separate push calls to split the closing tag safely",
   "Fixed: corrupted changelog entries from v1.13.1 through v1.13.3 restored"
  ]
 },
 {
  "ver": "1.13.3",
  "date": "2026-03-12",
  "items": [
   "Fixed: eliminated all invalid escape sequences in buildStaticHTML by switching to double-quoted strings",
   "Fixed: buildStaticHTML rewritten as push-to-array pattern",
   "Fixed: script block in static export split to avoid HTML parser conflicts",
   "Fixed: emoji fallback in resolveIcon uses String.fromCodePoint instead of a quoted literal"
  ]
 },
 {
  "ver": "1.13.2",
  "date": "2026-03-12",
  "items": [
   "Fixed: SyntaxError \"literal not terminated\" and \"unexpected token {\" — buildStaticHTML rewritten to use string concatenation instead of nested template literals",
   "Fixed: script tag in static export now uses string concat to avoid HTML parser conflicts"
  ]
 },
 {
  "ver": "1.13.1",
  "date": "2026-03-12",
  "items": [
   "Fixed: SyntaxError \"return not in function\" caused by closing script tag inside buildStaticHTML template literal",
   "Fixed: lazy-loaded images not showing — removed src=\"\" attribute that triggered onerror prematurely",
   "Fixed: IntersectionObserver no longer recreated on every renderGrid call",
   "Fixed: restored missing changelog entries v1.11.2 through v1.12.0"
  ]
 },
 {
  "ver": "1.13.0",
  "date": "2026-03-12",
  "items": [
   "Static HTML export — generates a fully self-contained read-only snapshot of the dashboard",
   "Images from images/ are embedded as base64 into the static file",
   "Static export includes tabs, items, theme, fonts — opens in any browser with no server",
   "New 🌐 Static tab in the Export / Import modal"
  ]
 },
 {
  "ver": "1.12.0",
  "date": "2026-03-12",
  "items": [
   "Lazy loading for images/ directory icons — loads only when scrolled into view via IntersectionObserver",
   "External URL images use native loading=\"lazy\" attribute",
   "Images fade in smoothly when loaded",
   "UI scaled up 8% globally via CSS zoom",
   "Search button excluded from scale increase"
  ]
 },
 {
  "ver": "1.11.6",
  "date": "2026-03-12",
  "items": [
   "Fixed: dashboard no longer saves when opening or closing a note in view mode",
   "Fixed: duplicate closeGlobalNote definition removed — was causing unpredictable behaviour",
   "Fixed: note dot and 👁 button update surgically without re-rendering the whole grid",
   "Changed: browser tab title now uses · instead of — as separator",
   "Perf: search now builds a Map instead of scanning allItemsFlat() per card"
  ]
 },
 {
  "ver": "1.11.5",
  "date": "2026-03-12",
  "items": [
   "Fixed: note dot and 👁 button now always consistent — re-renders card after note save instead of patching DOM",
   "Fixed: note indicator was not appearing/disappearing reliably in edit mode vs view mode"
  ]
 },
 {
  "ver": "1.11.4",
  "date": "2026-03-12",
  "items": [
   "Fixed: note saves now wired directly on oninput and onblur — no longer relies on close-time save",
   "Fixed: broken null-guard in saveGlobalNote was silently aborting saves",
   "Refactored: _findItem() helper used across all note save paths for consistency"
  ]
 },
 {
  "ver": "1.11.3",
  "date": "2026-03-12",
  "items": [
   "Fixed: notes not saving on desktop — ID type mismatch (int vs string from JSON) prevented item lookup",
   "Fixed: textarea blur event now also triggers save so edits are never lost",
   "Fixed: note dot and 👁 button correctly removed when note is cleared"
  ]
 },
 {
  "ver": "1.11.2",
  "date": "2026-03-12",
  "items": [
   "Fixed: notes not being saved when edited via the desktop popup",
   "Fixed: closing the note popup via ✕ or clicking outside now saves changes",
   "Fixed: note dot and 👁 button now removed from card when note text is fully cleared"
  ]
 },
 {
  "ver": "1.11.1",
  "date": "2026-03-12",
  "items": [
   "Image upload from the browser — pick a file, rename it, then upload to the images/ directory",
   "Filename can be edited before uploading; extension is preserved automatically",
   "Image grid refreshes automatically after a successful upload"
  ]
 },
 {
  "ver": "1.11.0",
  "date": "2026-03-12",
  "items": [
   "Images from the server images/ directory can be picked as item icons",
   "📁 Browse button in item icon field opens a grid of available images",
   "Images are loaded via images.php which lists files in the images/ directory"
  ]
 },
 {
  "ver": "1.10.0",
  "date": "2026-03-12",
  "items": [
   "Status indicator redesigned: full-width glowing bar at bottom of card instead of a small dot",
   "Green glow when reachable, red when down, animated scan when checking",
   "Checking animation uses the theme colour",
   "Each item runs its own independent reachability check, staggered 300ms apart",
   "Hover tooltip shows ✓ Reachable / ✗ Unreachable / Checking…"
  ]
 },
 {
  "ver": "1.9.0",
  "date": "2026-03-12",
  "items": [
   "Note dot and note button now follow the header theme colour",
   "Changing the gradient theme instantly updates note indicators to match",
   "Loading screen blocks the UI until data.json is fully loaded and theme is applied",
   "No more flash of default colours on page load"
  ]
 },
 {
  "ver": "1.8.0",
  "date": "2026-03-12",
  "items": [
   "Active tab is no longer saved — each visitor always starts on the first tab",
   "Public IP hidden by default on mobile — tap the green dot to reveal/hide it",
   "Edit button now shows only the ⚙ icon (no text), 150% larger, same tab bar height"
  ]
 },
 {
  "ver": "1.7.0",
  "date": "2026-03-12",
  "items": [
   "Notes are read-only in normal mode (👁 view) and editable in edit mode (✏️ edit)",
   "Note button only appears on cards that have a note in normal mode",
   "Note button always visible in edit mode so new notes can be added to any card",
   "Fixed hover jitter bug — note button no longer causes card layout shift on hover",
   "Note button overlays card without changing its size (no more padding-right trick)",
   "Green dot indicator now always visible in both modes"
  ]
 },
 {
  "ver": "1.6.0",
  "date": "2026-03-12",
  "items": [
   "Server-side persistence via PHP — changes visible to all visitors",
   "Data saved to data.json on the Apache/PHP server",
   "Mobile note editing uses a proper full-screen modal (multi-line, editable)",
   "Save status indicator in header (✓ Saved / ⚠ error)",
   "Graceful offline fallback to default data"
  ]
 },
 {
  "ver": "1.5.0",
  "date": "2026-03-12",
  "items": [
   "Full mobile & touch-friendly layout",
   "Header wraps gracefully on small screens",
   "Grid collapses to single column on mobile",
   "Card actions always visible on mobile (no hover needed)",
   "Note button shown as full-width bar below card on mobile",
   "Notes popup snaps to bottom sheet on mobile",
   "Modals slide up from bottom on mobile",
   "All tap targets enlarged to 36px+ for finger use",
   "Font sizes set to 16px on inputs to prevent iOS zoom"
  ]
 },
 {
  "ver": "1.4.0",
  "date": "2026-03-12",
  "items": [
   "Password protection for edit mode (default: \"changeme\")",
   "Change password option visible in edit mode nav",
   "Show/hide password toggle on all password inputs"
  ]
 },
 {
  "ver": "1.3.1",
  "date": "2026-03-12",
  "items": [
   "Notes popup repositioned back below the card at card width",
   "Notes textarea height reduced by 20% (175px → 140px)"
  ]
 },
 {
  "ver": "1.3.0",
  "date": "2026-03-12",
  "items": [
   "Search bar moved into header with toggle button",
   "Export / Import for tabs and items (JSON)",
   "Version badge with full changelog",
   "Website favicon (tab icon)",
   "Fixed: tags leaking between item edits",
   "Fixed: status indicator now uses fetch-based ping",
   "Fixed: notes text is now selectable and resizable"
  ]
 },
 {
  "ver": "1.2.0",
  "date": "2026-03-11",
  "items": [
   "Search bar with name/desc/tags scope toggles",
   "Collapsible columns",
   "Tags on cards — searchable",
   "Accent color per card (left border)",
   "Status indicator per item (opt-in ping check)",
   "Favicon auto-fetch from URL",
   "Custom column count per tab (1–6)",
   "Notes popup height increased to 175px"
  ]
 },
 {
  "ver": "1.1.0",
  "date": "2026-03-11",
  "items": [
   "Notes popup per item",
   "Duplicate items",
   "Move item to another tab/column",
   "Gradient theme editor with 12 presets + save custom",
   "Background color picker",
   "Public IP chip in header",
   "Tab drag-and-drop reorder",
   "Column drag-and-drop reorder",
   "Item drag-and-drop across columns",
   "Tab icons with emoji picker"
  ]
 },
 {
  "ver": "1.0.0",
  "date": "2026-03-11",
  "items": [
   "Initial dashboard",
   "Add / edit / delete items with emoji icon picker",
   "Add / delete / rename columns",
   "Add / delete / rename tabs",
   "Edit mode toggle with banner",
   "Dark theme with IBM Plex fonts",
   "LocalStorage persistence"
  ]
 }
];
