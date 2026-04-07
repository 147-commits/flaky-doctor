import { useState, useMemo } from "react";

// ── Design Tokens — strict palette: dark bg, white text layers, one teal accent, one red for fails ──
const T = {
  bg: "#101014", surface: "#18181e", surfaceHover: "#1f1f27",
  border: "rgba(255,255,255,0.06)", borderHover: "rgba(255,255,255,0.12)",
  text: "#d4d4d8", textMuted: "rgba(255,255,255,0.4)", textFaint: "rgba(255,255,255,0.22)",
  accent: "#5eead4", accentMuted: "rgba(94,234,212,0.15)", accentFaint: "rgba(94,234,212,0.07)",
  danger: "#f87171", dangerFaint: "rgba(248,113,113,0.08)",
  mono: "'IBM Plex Mono', monospace", sans: "'Manrope', sans-serif",
};

const ROOT_CAUSES = {
  timing: { label: "Timing / Race Condition", tag: "TIMING" },
  order_dependency: { label: "Test Order Dependency", tag: "ORDER" },
  environment: { label: "Environment Sensitivity", tag: "ENV" },
  data_coupling: { label: "Data Coupling", tag: "DATA" },
  resource_contention: { label: "Resource Contention", tag: "RESOURCE" },
  selector_fragility: { label: "Selector Fragility", tag: "SELECTOR" },
};
const SEVERITY = {
  stable: { label: "Stable", opacity: 0.35 },
  occasionally_flaky: { label: "Occasional", opacity: 0.55 },
  highly_flaky: { label: "Highly Flaky", opacity: 0.75 },
  toxic: { label: "Toxic", opacity: 1.0 },
};

// ── Seeded RNG ───────────────────────────────────────────────────────────────
const SEED = 42; let _rng = SEED;
function sr() { _rng = (_rng * 16807) % 2147483647; return (_rng - 1) / 2147483646; }
function resetSeed() { _rng = SEED; }

// ── Data Generation ──────────────────────────────────────────────────────────
function generateTests() {
  resetSeed();
  const stable = [
    "auth.spec.ts: should display login form","auth.spec.ts: should show password field","auth.spec.ts: should render logo",
    "auth.spec.ts: should show forgot password link","auth.spec.ts: should display signup button","auth.spec.ts: should validate empty email",
    "auth.spec.ts: should validate empty password","auth.spec.ts: should show loading spinner on submit",
    "auth.spec.ts: should render social login buttons","auth.spec.ts: should display terms link",
    "auth.spec.ts: should show privacy policy link","auth.spec.ts: should render captcha on third attempt",
    "auth.spec.ts: should display session timeout message","auth.spec.ts: should show account locked notice",
    "auth.spec.ts: should validate email format",
    "navigation.spec.ts: should render top nav","navigation.spec.ts: should highlight active page",
    "navigation.spec.ts: should show breadcrumbs","navigation.spec.ts: should collapse mobile menu",
    "navigation.spec.ts: should display search bar","navigation.spec.ts: should show user avatar",
    "navigation.spec.ts: should render notification bell","navigation.spec.ts: should display cart icon",
    "navigation.spec.ts: should show footer links","navigation.spec.ts: should render sidebar on desktop",
    "forms.spec.ts: should validate required fields","forms.spec.ts: should show character count",
    "forms.spec.ts: should render date picker","forms.spec.ts: should display file upload zone",
    "forms.spec.ts: should show form progress bar","forms.spec.ts: should validate phone number format",
    "forms.spec.ts: should render dropdown options","forms.spec.ts: should show tooltip on hover",
    "forms.spec.ts: should display inline errors","forms.spec.ts: should clear form on reset",
    "forms.spec.ts: should auto-save draft","forms.spec.ts: should show success toast",
    "forms.spec.ts: should validate postal code","forms.spec.ts: should render multi-step wizard",
    "forms.spec.ts: should show confirmation dialog",
    "api.spec.ts: should return 200 for health check","api.spec.ts: should handle 404 gracefully",
    "api.spec.ts: should parse JSON response","api.spec.ts: should send correct headers",
    "api.spec.ts: should timeout after 30s","api.spec.ts: should retry on 503",
    "api.spec.ts: should handle empty response body","api.spec.ts: should validate response schema",
    "api.spec.ts: should send auth token","api.spec.ts: should handle rate limiting",
    "api.spec.ts: should parse pagination headers","api.spec.ts: should handle CORS preflight",
    "api.spec.ts: should compress request payload","api.spec.ts: should log request duration",
    "api.spec.ts: should handle malformed JSON",
    "components.spec.ts: should render button variants","components.spec.ts: should show modal overlay",
    "components.spec.ts: should display accordion panels","components.spec.ts: should render tab navigation",
    "components.spec.ts: should show progress bar","components.spec.ts: should display skeleton loader",
    "components.spec.ts: should render avatar with fallback","components.spec.ts: should show badge count",
    "components.spec.ts: should display chip list","components.spec.ts: should render card layout",
    "components.spec.ts: should show empty state","components.spec.ts: should display error boundary",
    "components.spec.ts: should render toggle switch","components.spec.ts: should show slider control",
    "components.spec.ts: should display color picker",
    "a11y.spec.ts: should have correct aria labels","a11y.spec.ts: should support keyboard navigation",
    "a11y.spec.ts: should meet contrast ratio","a11y.spec.ts: should announce screen reader text",
    "a11y.spec.ts: should focus trap in modal","a11y.spec.ts: should show skip to content link",
    "a11y.spec.ts: should support reduced motion","a11y.spec.ts: should have correct heading hierarchy",
    "a11y.spec.ts: should provide alt text for images","a11y.spec.ts: should support high contrast mode",
    "a11y.spec.ts: should render focus indicators","a11y.spec.ts: should support voice control",
    "a11y.spec.ts: should have correct tab order","a11y.spec.ts: should announce loading states",
    "a11y.spec.ts: should provide error descriptions",
  ];
  const flaky = [
    { n: "checkout.spec.ts: should update cart badge after adding item", r: 0.15, rc: "timing", fm: "AssertionError: expected '.cart-badge' text to be '3' but got '2'\n    at checkout.spec.ts:47:12", d: "Test asserts cart badge immediately after click, but the update is async. On slower CI, the assertion fires before the DOM updates.", c: `test('should update cart badge', async ({ page }) => {\n  await page.goto('/products');\n  await page.click('[data-testid="add-to-cart-btn"]');\n  // BUG: No wait for async cart update\n  const badge = await page.textContent('.cart-badge');\n  expect(badge).toBe('3');\n});`, f: `test('should update cart badge', async ({ page }) => {\n  await page.goto('/products');\n  await page.click('[data-testid="add-to-cart-btn"]');\n  // FIX: Wait for async update\n  await page.waitForFunction(\n    () => document.querySelector('.cart-badge')?.textContent === '3',\n    { timeout: 5000 }\n  );\n  const badge = await page.textContent('.cart-badge');\n  expect(badge).toBe('3');\n});` },
    { n: "search.spec.ts: should show autocomplete suggestions", r: 0.20, rc: "timing", fm: "TimeoutError: waiting for '.autocomplete-dropdown'\n    timeout: 3000ms", d: "Autocomplete has a 300ms debounce. The 3s timeout is too tight for CI.", c: `test('should show autocomplete', async ({ page }) => {\n  await page.fill('#search-input', 'lap');\n  await page.waitForSelector('.autocomplete-dropdown', { timeout: 3000 });\n});`, f: `test('should show autocomplete', async ({ page }) => {\n  await page.fill('#search-input', 'lap');\n  // FIX: Wait for API response first\n  await page.waitForResponse(r => r.url().includes('/api/autocomplete'));\n  await page.waitForSelector('.autocomplete-dropdown', { timeout: 10000 });\n});` },
    { n: "notifications.spec.ts: should dismiss toast after 5s", r: 0.25, rc: "timing", fm: "AssertionError: expected '.toast-notification' to not exist", d: "Fixed 5s wait matches the toast timer exactly. Any scheduling delay means the toast is still visible.", c: `test('should dismiss toast', async ({ page }) => {\n  await page.click('#trigger-notification');\n  await page.waitForTimeout(5000);\n  await expect(page.locator('.toast')).not.toBeVisible();\n});`, f: `test('should dismiss toast', async ({ page }) => {\n  await page.click('#trigger-notification');\n  // FIX: Wait for element to actually disappear\n  await page.waitForSelector('.toast', {\n    state: 'hidden', timeout: 10000\n  });\n});` },
    { n: "settings.spec.ts: should persist theme preference", r: 0.22, rc: "data_coupling", fm: "AssertionError: localStorage.getItem('theme') is null", d: "localStorage may already have a 'theme' key from a previous test. Clear storage at test start.", c: `test('should persist theme', async ({ page }) => {\n  await page.click('[data-testid="theme-toggle"]');\n  const theme = await page.evaluate(() => localStorage.getItem('theme'));\n  expect(theme).toBe('dark');\n});`, f: `test('should persist theme', async ({ page }) => {\n  // FIX: Clear storage first\n  await page.evaluate(() => localStorage.clear());\n  await page.reload();\n  await page.click('[data-testid="theme-toggle"]');\n  await page.waitForFunction(() => localStorage.getItem('theme') === 'dark');\n});` },
    { n: "upload.spec.ts: should show progress bar", r: 0.18, rc: "resource_contention", fm: "TimeoutError: waiting for '[data-testid=\"progress-bar\"]'", d: "Real file upload competes for disk I/O with parallel tests. Mock the upload endpoint.", c: `test('should show progress', async ({ page }) => {\n  const input = page.locator('input[type="file"]');\n  await input.setInputFiles('./fixtures/large-file.zip');\n  await page.waitForSelector('[data-testid="progress-bar"]');\n});`, f: `test('should show progress', async ({ page }) => {\n  // FIX: Mock upload\n  await page.route('**/api/upload', route =>\n    route.fulfill({ status: 200, body: '{"progress":50}' })\n  );\n  const input = page.locator('input[type="file"]');\n  await input.setInputFiles('./fixtures/large-file.zip');\n  await page.waitForSelector('[data-testid="progress-bar"]');\n});` },
    { n: "websocket.spec.ts: should receive realtime notification", r: 0.28, rc: "environment", fm: "TimeoutError: waiting for '.realtime-notification'", d: "WebSocket connections are unreliable in CI. Mock the WebSocket.", c: `test('should receive notification', async ({ page }) => {\n  await fetch('http://localhost:3001/api/send-notification', { method: 'POST' });\n  await page.waitForSelector('.realtime-notification', { timeout: 10000 });\n});`, f: `test('should receive notification', async ({ page }) => {\n  // FIX: Mock WebSocket\n  await page.evaluate(() => {\n    window.WebSocket = class extends EventTarget {\n      constructor() { super(); setTimeout(() => {\n        this.dispatchEvent(new MessageEvent('message',\n          { data: '{"type":"notification","text":"New message"}' }));\n      }, 100); }\n    };\n  });\n  await page.waitForSelector('.realtime-notification');\n});` },
    { n: "drag-drop.spec.ts: should reorder list items", r: 0.30, rc: "selector_fragility", fm: "Error: Target element is not visible or interactable", d: "nth-child selectors break when order changes. Use data-testid and manual mouse events.", c: `test('should reorder items', async ({ page }) => {\n  const source = page.locator('.task-card:nth-child(1)');\n  const target = page.locator('.task-card:nth-child(3)');\n  await source.dragTo(target);\n});`, f: `test('should reorder items', async ({ page }) => {\n  // FIX: Use stable selectors + manual drag\n  const source = page.locator('[data-testid="task-card-1"]');\n  const target = page.locator('[data-testid="task-card-3"]');\n  await source.waitFor({ state: 'visible' });\n  const sb = await source.boundingBox();\n  const tb = await target.boundingBox();\n  await page.mouse.move(sb.x+sb.width/2, sb.y+sb.height/2);\n  await page.mouse.down();\n  await page.mouse.move(tb.x+tb.width/2, tb.y+tb.height/2, {steps:10});\n  await page.mouse.up();\n});` },
    { n: "table.spec.ts: should sort by column click", r: 0.11, rc: "data_coupling", fm: "AssertionError: expected 'Zebra Corp' to equal 'Alpha Inc'", d: "Column may already be sorted desc from a previous test. Test doesn't check initial sort state.", c: `test('should sort by column', async ({ page }) => {\n  await page.click('th[data-column="name"]');\n  const first = await page.textContent('tbody tr:first-child td');\n  expect(first).toBe('Alpha Inc');\n});`, f: `test('should sort by column', async ({ page }) => {\n  // FIX: Ensure ascending sort\n  await page.click('th[data-column="name"]');\n  const dir = await page.getAttribute('th[data-column="name"]', 'aria-sort');\n  if (dir === 'descending') await page.click('th[data-column="name"]');\n  await page.waitForSelector('th[data-column="name"][aria-sort="ascending"]');\n});` },
    { n: "pagination.spec.ts: should load next page", r: 0.10, rc: "timing", fm: "AssertionError: expected 10 to equal 20", d: "Next page triggers API call. Count assertion runs before new items render.", c: `test('should load next page', async ({ page }) => {\n  await page.click('[data-testid="next-page"]');\n  const items = await page.$$('.product-card');\n  expect(items.length).toBe(20);\n});`, f: `test('should load next page', async ({ page }) => {\n  await page.click('[data-testid="next-page"]');\n  // FIX: Wait for API + DOM\n  await page.waitForResponse(r => r.url().includes('page=2'));\n  await page.waitForSelector('.product-card:nth-child(20)');\n});` },
    { n: "payment.spec.ts: should validate card number", r: 0.16, rc: "order_dependency", fm: "AssertionError: expected '' to contain 'Invalid card number'", d: "Payment page redirects if no items in session. Previous test must add items first.", c: `test('should validate card', async ({ page }) => {\n  await page.goto('/checkout/payment');\n  await page.fill('#card-number', '1234');\n  await page.click('#submit-payment');\n  const err = await page.textContent('.error-message');\n  expect(err).toContain('Invalid card number');\n});`, f: `test('should validate card', async ({ page }) => {\n  // FIX: Self-contained setup\n  await page.goto('/checkout/payment');\n  await page.evaluate(() =>\n    sessionStorage.setItem('cart', JSON.stringify([{id:1,qty:1}]))\n  );\n  await page.reload();\n  await page.fill('#card-number', '1234');\n  await page.click('#submit-payment');\n  await page.waitForSelector('.error-message');\n});` },
  ];
  const hFlaky = [
    { n: "video-player.spec.ts: should autoplay when visible", r: 0.55, rc: "environment", fm: "DOMException: play() request was interrupted", d: "Browser autoplay policies differ across environments. Chrome headless blocks autoplay without user gesture.", c: `test('should autoplay', async ({ page }) => {\n  await page.goto('/media/video-123');\n  const playing = await page.evaluate(() => !document.querySelector('video').paused);\n  expect(playing).toBe(true);\n});`, f: `test('should autoplay', async ({ page }) => {\n  // FIX: Grant permissions + wait for event\n  await page.context().grantPermissions([]);\n  await page.goto('/media/video-123');\n  await page.waitForFunction(() => {\n    const v = document.querySelector('video');\n    return v && !v.paused && v.readyState >= 2;\n  }, { timeout: 10000 });\n});` },
    { n: "clipboard.spec.ts: should copy text to clipboard", r: 0.60, rc: "environment", fm: "NotAllowedError: Document is not focused.", d: "Clipboard API requires document focus and explicit permissions. Headless mode may not have focus.", c: `test('should copy text', async ({ page }) => {\n  await page.click('#copy-link-btn');\n  const text = await page.evaluate(() => navigator.clipboard.readText());\n  expect(text).toContain('https://app.example.com/');\n});`, f: `test('should copy text', async ({ page }) => {\n  // FIX: Grant permissions + verify via UI\n  await page.context().grantPermissions(['clipboard-read','clipboard-write']);\n  await page.bringToFront();\n  await page.click('#copy-link-btn');\n  await page.waitForSelector('.copy-success-toast');\n});` },
    { n: "geolocation.spec.ts: should show nearest store", r: 0.45, rc: "environment", fm: "Error: Geolocation permission denied", d: "CI environments don't have location services. Without mocking, the permission is auto-denied.", c: `test('should show nearest store', async ({ page }) => {\n  await page.goto('/stores');\n  const name = await page.textContent('.nearest-store-name');\n  expect(name).toBeTruthy();\n});`, f: `test('should show nearest store', async ({ page }) => {\n  // FIX: Mock geolocation\n  await page.context().grantPermissions(['geolocation']);\n  await page.context().setGeolocation({latitude:37.77,longitude:-122.41});\n  await page.goto('/stores');\n  await page.waitForSelector('.nearest-store-name');\n});` },
    { n: "date-picker.spec.ts: should select today's date", r: 0.40, rc: "data_coupling", fm: "AssertionError: expected '2026-03-16' to equal '2026-03-15'", d: "Test runs near midnight can fail when 'today' changes between click and assertion. Use clock mocking.", c: `test("should select today", async ({ page }) => {\n  await page.click('.today-btn');\n  const val = await page.inputValue('#date-input');\n  expect(val).toBe(new Date().toISOString().split('T')[0]);\n});`, f: `test("should select today", async ({ page }) => {\n  // FIX: Mock the clock\n  await page.clock.setFixedTime(new Date('2026-06-15T12:00:00Z'));\n  await page.goto('/booking');\n  await page.click('.today-btn');\n  expect(await page.inputValue('#date-input')).toBe('2026-06-15');\n});` },
    { n: "animation.spec.ts: should complete slide transition", r: 0.42, rc: "timing", fm: "AssertionError: expected 'translateX(-50%)' not 'none'", d: "Fixed 500ms timeout doesn't account for variable animation duration on slow CI machines.", c: `test('should complete slide', async ({ page }) => {\n  await page.click('.next-slide');\n  await page.waitForTimeout(500);\n  const t = await page.locator('.slide').evaluate(el => getComputedStyle(el).transform);\n  expect(t).toBe('none');\n});`, f: `test('should complete slide', async ({ page }) => {\n  // FIX: Disable animations\n  await page.emulateMedia({ reducedMotion: 'reduce' });\n  await page.click('.next-slide');\n  await page.waitForFunction(() =>\n    getComputedStyle(document.querySelector('.slide')).transform === 'none'\n  , { timeout: 5000 });\n});` },
    { n: "responsive.spec.ts: should switch to mobile layout", r: 0.48, rc: "environment", fm: "AssertionError: '.mobile-menu' is hidden", d: "Viewport resize after load may not trigger media queries. Set viewport before navigation.", c: `test('should show mobile layout', async ({ page }) => {\n  await page.goto('/');\n  await page.setViewportSize({ width: 768, height: 1024 });\n  await expect(page.locator('.mobile-menu')).toBeVisible();\n});`, f: `test('should show mobile layout', async ({ page }) => {\n  // FIX: Set viewport BEFORE navigation\n  await page.setViewportSize({ width: 767, height: 1024 });\n  await page.goto('/');\n  await page.waitForLoadState('networkidle');\n  await page.waitForFunction(() => {\n    const m = document.querySelector('.mobile-menu');\n    return m && getComputedStyle(m).display !== 'none';\n  });\n});` },
    { n: "file-download.spec.ts: should download report as PDF", r: 0.50, rc: "resource_contention", fm: "ENOENT: no such file or directory", d: "Download path is ephemeral. Parallel tests writing to /tmp cause collisions.", c: `test('should download PDF', async ({ page }) => {\n  const [dl] = await Promise.all([\n    page.waitForEvent('download'),\n    page.click('#download-report'),\n  ]);\n  expect(fs.existsSync(await dl.path())).toBe(true);\n});`, f: `test('should download PDF', async ({ page }) => {\n  const [dl] = await Promise.all([\n    page.waitForEvent('download', { timeout: 30000 }),\n    page.click('#download-report'),\n  ]);\n  // FIX: Save to unique path\n  const p = path.join(os.tmpdir(), \`report-\${Date.now()}.pdf\`);\n  await dl.saveAs(p);\n  expect(fs.existsSync(p)).toBe(true);\n  fs.unlinkSync(p);\n});` },
    { n: "multi-tab.spec.ts: should sync state across tabs", r: 0.58, rc: "resource_contention", fm: "Error: Target page has been closed", d: "Multi-tab tests are inherently fragile. Cross-tab sync has unpredictable timing in CI.", c: `test('should sync tabs', async ({ page, context }) => {\n  const p2 = await context.newPage();\n  await p2.goto('/dashboard');\n  await page.click('#update-settings');\n  await p2.waitForSelector('.settings-updated-badge');\n});`, f: `test('should sync tabs', async ({ page, context }) => {\n  const p2 = await context.newPage();\n  await p2.goto('/dashboard');\n  await p2.waitForLoadState('networkidle');\n  await page.bringToFront();\n  await page.click('#update-settings');\n  await p2.bringToFront();\n  // FIX: Explicit wait\n  await p2.waitForFunction(() =>\n    document.querySelector('.settings-updated-badge') !== null\n  , { timeout: 10000 });\n});` },
    { n: "sse.spec.ts: should display live stock price", r: 0.52, rc: "environment", fm: "TimeoutError: Timeout 15000ms exceeded", d: "SSE connection unreliable in CI. Network restrictions can block the event stream.", c: `test('should show price', async ({ page }) => {\n  await page.goto('/stocks/AAPL');\n  await page.waitForFunction(\n    () => document.querySelector('.stock-price')?.textContent !== '--'\n  , { timeout: 15000 });\n});`, f: `test('should show price', async ({ page }) => {\n  // FIX: Mock SSE\n  await page.route('**/api/stocks/stream*', route =>\n    route.fulfill({ status: 200, contentType: 'text/event-stream',\n      body: 'data: {"symbol":"AAPL","price":187.50}\\\\n\\\\n' })\n  );\n  await page.goto('/stocks/AAPL');\n  await page.waitForFunction(\n    () => document.querySelector('.stock-price')?.textContent !== '--'\n  );\n});` },
    { n: "lazy-load.spec.ts: should load images below fold", r: 0.38, rc: "timing", fm: "AssertionError: placeholder src doesn't match /products/", d: "scrollBy doesn't guarantee target enters viewport. Use scrollIntoViewIfNeeded().", c: `test('should lazy load images', async ({ page }) => {\n  await page.evaluate(() => window.scrollBy(0, 1000));\n  const src = await page.locator('.product-image:nth-child(10)').getAttribute('src');\n  expect(src).toMatch(/products\\/.*\\.jpg/);\n});`, f: `test('should lazy load images', async ({ page }) => {\n  const img = page.locator('.product-image').nth(9);\n  await img.scrollIntoViewIfNeeded();\n  // FIX: Wait for lazy load\n  await page.waitForFunction(() => {\n    const el = document.querySelectorAll('.product-image')[9];\n    return el?.src && !el.src.startsWith('data:');\n  });\n});` },
  ];
  const toxic = [
    { n: "checkout-e2e.spec.ts: should complete full purchase flow", r: 0.70, rc: "order_dependency", fm: "Error: Redirected to '/login' — session expired", d: "Depends on login.spec.ts AND product.spec.ts running first. Each E2E test must be self-contained.", c: `test('should complete purchase', async ({ page }) => {\n  // Depends on login.spec.ts running first\n  await page.goto('/checkout');\n  await page.fill('#card-number', '4242424242424242');\n  await page.click('#place-order');\n  await page.waitForSelector('.order-confirmation');\n});`, f: `test('should complete purchase', async ({ page }) => {\n  // FIX: Self-contained\n  await page.goto('/login');\n  await page.fill('#email', 'test@example.com');\n  await page.fill('#password', 'testpass123');\n  await page.click('#login-btn');\n  await page.waitForURL('/dashboard');\n  await page.goto('/products/widget-1');\n  await page.click('[data-testid="add-to-cart"]');\n  await page.goto('/checkout');\n  await page.fill('#card-number', '4242424242424242');\n  await page.click('#place-order');\n  await page.waitForSelector('.order-confirmation', { timeout: 15000 });\n});` },
    { n: "data-grid.spec.ts: should export 10k rows to CSV", r: 0.65, rc: "resource_contention", fm: "page crashed: Out of memory", d: "10k rows exhausts browser memory in CI containers. Use small dataset for UI verification.", c: `test('should export CSV', async ({ page }) => {\n  await page.click('#select-all');\n  await page.click('#export-csv');\n  const [dl] = await Promise.all([\n    page.waitForEvent('download', { timeout: 30000 }),\n    page.click('#confirm-export'),\n  ]);\n});`, f: `test('should export CSV', async ({ page }) => {\n  // FIX: Small dataset + mock\n  await page.goto('/admin/data-grid?limit=100');\n  await page.click('#select-all');\n  await page.route('**/api/export', route =>\n    route.fulfill({ status: 200, contentType: 'text/csv',\n      body: 'id,name\\n1,Test', headers: {\n        'Content-Disposition': 'attachment; filename=export.csv'\n      }})\n  );\n  const [dl] = await Promise.all([\n    page.waitForEvent('download', { timeout: 10000 }),\n    page.click('#export-csv'),\n  ]);\n});` },
    { n: "parallel-db.spec.ts: should create unique user", r: 0.75, rc: "data_coupling", fm: "UNIQUE constraint failed: users.email", d: "Hardcoded 'test@example.com' collides in parallel. Use unique identifiers.", c: `test('should create user', async ({ page }) => {\n  await page.fill('#email', 'test@example.com');\n  await page.fill('#password', 'Password123!');\n  await page.click('#signup-btn');\n  await page.waitForSelector('.welcome-message');\n});`, f: `test('should create user', async ({ page }) => {\n  // FIX: Unique email per run\n  const email = \`test-\${Date.now()}@example.com\`;\n  await page.fill('#email', email);\n  await page.fill('#password', 'Password123!');\n  await page.click('#signup-btn');\n  await page.waitForSelector('.welcome-message', { timeout: 10000 });\n  await page.request.delete(\`/api/users?email=\${encodeURIComponent(email)}\`);\n});` },
    { n: "cron-job.spec.ts: should trigger report at midnight", r: 0.80, rc: "environment", fm: "'last_generated' timestamp is from yesterday", d: "Waiting for a real cron in a UI test is fundamentally wrong. Trigger the job directly.", c: `test('should trigger report', async ({ page }) => {\n  const ms = /*calc ms until midnight*/60000;\n  await page.waitForTimeout(Math.min(ms, 60000));\n  await page.reload();\n});`, f: `test('should trigger report', async ({ page }) => {\n  // FIX: Mock clock + trigger directly\n  await page.clock.setFixedTime(new Date('2026-06-15T00:00:00Z'));\n  const resp = await page.request.post('/api/admin/trigger-report',\n    { headers: { 'X-Test-Auth': 'admin-token' } });\n  expect(resp.ok()).toBe(true);\n  await page.reload();\n  await page.waitForSelector('.last-generated');\n});` },
    { n: "third-party-widget.spec.ts: should load chat widget", r: 0.72, rc: "environment", fm: "TimeoutError: '#intercom-container iframe' timeout 20000ms", d: "Depends on Intercom's CDN. Any network issue causes failure. Mock third-party widgets.", c: `test('should load chat', async ({ page }) => {\n  await page.waitForSelector('#intercom-container iframe', { timeout: 20000 });\n  const frame = page.frameLocator('#intercom-container iframe');\n  await expect(frame.locator('.intercom-launcher')).toBeVisible();\n});`, f: `test('should load chat', async ({ page }) => {\n  // FIX: Mock third-party\n  await page.route('**/widget.intercom.io/**', route =>\n    route.fulfill({ status: 200, contentType: 'text/html',\n      body: '<div class="intercom-launcher">Chat</div>' })\n  );\n  await page.goto('/');\n  await page.waitForSelector('#intercom-container', { timeout: 5000 });\n});` },
  ];
  const tests = []; let id = 1;
  stable.forEach(name => { tests.push({ id: id++, name, file: name.split(":")[0], flakeRate: 0, rootCause: "none", category: "stable" }); });
  flaky.forEach(d => { tests.push({ id: id++, name: d.n, file: d.n.split(":")[0], flakeRate: d.r, rootCause: d.rc, category: "occasionally_flaky", failMsg: d.fm, diagnosis: d.d, code: d.c, fix: d.f }); });
  hFlaky.forEach(d => { tests.push({ id: id++, name: d.n, file: d.n.split(":")[0], flakeRate: d.r, rootCause: d.rc, category: "highly_flaky", failMsg: d.fm, diagnosis: d.d, code: d.c, fix: d.f }); });
  toxic.forEach(d => { tests.push({ id: id++, name: d.n, file: d.n.split(":")[0], flakeRate: d.r, rootCause: d.rc, category: "toxic", failMsg: d.fm, diagnosis: d.d, code: d.c, fix: d.f }); });
  return tests;
}

function genHistory(tests, n = 30) { resetSeed(); const h = {}; tests.forEach(t => { h[t.id] = []; }); for (let r = 0; r < n; r++) tests.forEach(t => { h[t.id].push(sr() > t.flakeRate ? "passed" : "failed"); }); return h; }
function calcScores(tests, hist) {
  return tests.map(t => {
    const runs = hist[t.id] || []; const p = runs.filter(r => r === "passed").length; const f = runs.filter(r => r === "failed").length; const tot = p + f;
    if (!tot) return { ...t, flakinessScore: 0, failRate: 0, flipCount: 0, last10: [] };
    const fr = f / tot; let flips = 0; for (let i = 1; i < runs.length; i++) if (runs[i] !== runs[i-1]) flips++;
    const flipRate = flips / Math.max(runs.length - 1, 1); const raw = fr * 0.65 + flipRate * 0.35;
    const score = Math.min(100, Math.round(raw * 120));
    let cat = score === 0 ? "stable" : score <= 20 ? "occasionally_flaky" : score <= 50 ? "highly_flaky" : "toxic";
    return { ...t, category: cat, flakinessScore: score, failRate: Math.round(fr * 1000) / 10, flipCount: flips, last10: runs.slice(-10), passes: p, failures: f, totalRuns: tot };
  }).sort((a, b) => b.flakinessScore - a.flakinessScore);
}
function genTrend(base) { const t = []; for (let i = 0; i < 30; i++) { const n = Math.sin(i*0.3)*5, d = Math.min(i*0.3,8), imp = i>20?(i-20)*1.5:0; t.push({ day: i+1, health: Math.max(0,Math.min(100,Math.round(base-d+imp+n))) }); } return t; }

// ── Components ───────────────────────────────────────────────────────────────

function Gauge({ score, size = 160 }) {
  const r = (size-18)/2, c = Math.PI*r, off = c-(score/100)*c;
  return (<div style={{ position:"relative", width:size, height:size }}>
    <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={T.border} strokeWidth="7"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={T.accent} strokeWidth="7" strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round" style={{ transition:"stroke-dashoffset 1s ease", opacity:0.8 }}/>
    </svg>
    <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
      <span style={{ fontFamily:T.mono, fontSize:size*0.25, fontWeight:700, color:T.text }}>{score}</span>
      <span style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, textTransform:"uppercase", letterSpacing:2, marginTop:2 }}>Health</span>
    </div>
  </div>);
}
function Dots({ runs }) { return (<div style={{ display:"flex", gap:3 }}>{runs.map((r,i) => (<div key={i} style={{ width:6, height:6, borderRadius:"50%", backgroundColor: r==="passed"?T.accent:T.danger, opacity: r==="passed"?0.45:0.75 }}/>))}</div>); }
function Badge({ category }) { const s = SEVERITY[category]||SEVERITY.stable; const bad = category==="toxic"; return (<span style={{ display:"inline-block", padding:"2px 8px", borderRadius:3, background: bad?T.dangerFaint:T.accentFaint, color: bad?T.danger:T.accent, fontSize:9, fontWeight:600, fontFamily:T.mono, textTransform:"uppercase", letterSpacing:0.5, opacity:s.opacity }}>{s.label}</span>); }
function Metric({ label, value, sub }) { return (<div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:6, padding:"16px 18px" }}><div style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5, marginBottom:7 }}>{label}</div><div style={{ fontFamily:T.mono, fontSize:24, fontWeight:700, color:T.text, lineHeight:1 }}>{value}</div>{sub && <div style={{ fontFamily:T.sans, fontSize:11, color:T.textFaint, marginTop:5 }}>{sub}</div>}</div>); }
function Chart({ data, dk, w=440, h=56 }) { if(!data?.length)return null; const vals=data.map(d=>d[dk]), mn=Math.min(...vals), mx=Math.max(...vals), rng=mx-mn||1; const pts=vals.map((v,i)=>`${(i/(vals.length-1))*w},${h-((v-mn)/rng)*(h-8)-4}`).join(" "); return (<svg width={w} height={h} style={{overflow:"visible"}}><polyline points={pts} fill="none" stroke={T.accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.55"/></svg>); }

function Diff({ original: o, fixed: f }) {
  if(!o||!f) return null;
  const ol=o.split("\n"), fl=f.split("\n"), os=new Set(ol.map(l=>l.trim())), fs=new Set(fl.map(l=>l.trim()));
  const ns = { fontFamily:T.mono, fontSize:11, color:T.textFaint, marginRight:10, userSelect:"none" };
  return (<div style={{ fontFamily:T.mono, fontSize:11.5, lineHeight:1.8, borderRadius:5, overflow:"hidden", border:`1px solid ${T.border}` }}>
    <div style={{ padding:"7px 14px", background:T.dangerFaint, borderBottom:`1px solid ${T.border}` }}><span style={{ color:T.textMuted, fontSize:9, textTransform:"uppercase", letterSpacing:1.5, fontFamily:T.mono }}>Before</span></div>
    <div style={{ padding:"8px 14px", background:"rgba(0,0,0,0.2)", overflowX:"auto" }}>
      {ol.map((l,i) => { const rm=!fs.has(l.trim())&&l.trim(); return (<div key={i} style={{ whiteSpace:"pre", color:rm?T.danger:T.textMuted, background:rm?T.dangerFaint:"transparent", padding:"0 3px", borderRadius:2, opacity:rm?0.85:0.55 }}><span style={ns}>{String(i+1).padStart(2)}</span>{rm&&<span style={{color:T.danger,marginRight:3}}>-</span>}{l}</div>); })}
    </div>
    <div style={{ padding:"7px 14px", background:T.accentFaint, borderTop:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}` }}><span style={{ color:T.textMuted, fontSize:9, textTransform:"uppercase", letterSpacing:1.5, fontFamily:T.mono }}>After</span></div>
    <div style={{ padding:"8px 14px", background:"rgba(0,0,0,0.2)", overflowX:"auto" }}>
      {fl.map((l,i) => { const ad=!os.has(l.trim())&&l.trim(); return (<div key={i} style={{ whiteSpace:"pre", color:ad?T.accent:T.textMuted, background:ad?T.accentFaint:"transparent", padding:"0 3px", borderRadius:2, opacity:ad?0.85:0.55 }}><span style={ns}>{String(i+1).padStart(2)}</span>{ad&&<span style={{color:T.accent,marginRight:3}}>+</span>}{l}</div>); })}
    </div>
  </div>);
}

function DistBar({ dist }) {
  const segs = [{ k:"stable", l:"Stable", c:dist.stable }, { k:"occasionally_flaky", l:"Occasional", c:dist.occasionally_flaky }, { k:"highly_flaky", l:"Highly Flaky", c:dist.highly_flaky }, { k:"toxic", l:"Toxic", c:dist.toxic }];
  const ops = [0.2, 0.4, 0.6, 0.85];
  return (<div>
    <div style={{ display:"flex", height:7, borderRadius:999, overflow:"hidden", gap:2, marginBottom:12 }}>
      {segs.map((s,i) => (<div key={s.k} style={{ flex:s.c||0.01, backgroundColor: s.k==="toxic"?T.danger:T.accent, opacity:ops[i], transition:"flex 0.4s" }}/>))}
    </div>
    <div style={{ display:"flex", gap:18, flexWrap:"wrap" }}>
      {segs.map((s,i) => (<div key={s.k} style={{ display:"flex", alignItems:"center", gap:5 }}>
        <div style={{ width:5, height:5, borderRadius:1, backgroundColor: s.k==="toxic"?T.danger:T.accent, opacity:ops[i] }}/>
        <span style={{ fontFamily:T.sans, fontSize:11, color:T.textMuted }}>{s.l} <span style={{ color:T.text, fontWeight:600, fontFamily:T.mono }}>{s.c}</span></span>
      </div>))}
    </div>
  </div>);
}

// ── App ──────────────────────────────────────────────────────────────────────

export default function FlakyDoctor() {
  const [page, setPage] = useState("dashboard");
  const [selId, setSelId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [showFix, setShowFix] = useState(false);
  const [upload, setUpload] = useState(null);

  const all = useMemo(() => generateTests(), []);
  const hist = useMemo(() => genHistory(all), [all]);
  const scores = useMemo(() => calcScores(all, hist), [all, hist]);
  const dist = useMemo(() => ({ stable: scores.filter(s=>s.category==="stable").length, occasionally_flaky: scores.filter(s=>s.category==="occasionally_flaky").length, highly_flaky: scores.filter(s=>s.category==="highly_flaky").length, toxic: scores.filter(s=>s.category==="toxic").length }), [scores]);
  const health = useMemo(() => Math.round(Math.max(0, Math.min(100, (dist.stable*100+dist.occasionally_flaky*60+dist.highly_flaky*30)/scores.length))), [scores, dist]);
  const trend = useMemo(() => genTrend(health), [health]);
  const totalFlaky = dist.occasionally_flaky + dist.highly_flaky + dist.toxic;
  const hrs = dist.toxic*4.2 + dist.highly_flaky*2.8 + dist.occasionally_flaky*1.2;
  const filtered = useMemo(() => filter==="all"?scores:scores.filter(s=>s.category===filter), [scores, filter]);
  const sel = useMemo(() => scores.find(s=>s.id===selId), [scores, selId]);
  const rcStats = useMemo(() => { const s = {}; scores.forEach(t => { if(t.rootCause && t.rootCause!=="none" && ROOT_CAUSES[t.rootCause]) s[t.rootCause]=(s[t.rootCause]||0)+1; }); return Object.entries(s).sort((a,b)=>b[1]-a[1]); }, [scores]);

  const nav = (id) => { setSelId(id); setShowFix(false); setPage("detail"); };
  const rh = (e,on) => { e.currentTarget.style.background = on ? T.surfaceHover : "transparent"; };

  return (<div style={{ minHeight:"100vh", background:T.bg, color:T.text, fontFamily:T.sans }}>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet"/>
    <style>{`*{box-sizing:border-box;margin:0;padding:0}::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.07);border-radius:3px}@keyframes fadeIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}@keyframes slideUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>

    {/* Header */}
    <header style={{ padding:"12px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:T.bg, position:"sticky", top:0, zIndex:100 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer" }} onClick={()=>{setPage("dashboard");setSelId(null);}}>
        <div style={{ width:28, height:28, borderRadius:5, background:T.accentFaint, border:`1px solid ${T.accent}22`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <span style={{ fontFamily:T.mono, fontSize:14, color:T.accent, fontWeight:700 }}>+</span>
        </div>
        <span style={{ fontFamily:T.mono, fontWeight:700, fontSize:15, color:T.text }}>FlakyDoctor</span>
      </div>
      <nav style={{ display:"flex", gap:2 }}>
        {["dashboard","tests","upload"].map(t => (<button key={t} onClick={()=>{setPage(t);setSelId(null);}} style={{ padding:"6px 14px", borderRadius:4, border:"none", cursor:"pointer", fontFamily:T.sans, fontSize:12, fontWeight:500, background: page===t?T.accentFaint:"transparent", color: page===t?T.accent:T.textMuted, transition:"all 0.1s", textTransform:"capitalize" }}>{t}</button>))}
      </nav>
    </header>

    <main style={{ maxWidth:1060, margin:"0 auto", padding:"24px 18px" }}>

      {/* Dashboard */}
      {page==="dashboard" && (<div style={{ animation:"fadeIn 0.3s ease-out" }}>
        <h1 style={{ fontFamily:T.mono, fontSize:18, fontWeight:700, marginBottom:3 }}>Test Suite Vitals</h1>
        <p style={{ color:T.textFaint, fontSize:12, marginBottom:24 }}>115 tests · 30 runs</p>

        <div style={{ display:"grid", gridTemplateColumns:"170px 1fr", gap:16, marginBottom:24 }}>
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:20, display:"flex", flexDirection:"column", alignItems:"center" }}>
            <Gauge score={health}/>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
            <Metric label="Total" value={scores.length}/>
            <Metric label="Flaky" value={totalFlaky} sub={`${Math.round(totalFlaky/scores.length*100)}%`}/>
            <Metric label="Toxic" value={dist.toxic} sub="Need fixing now"/>
            <Metric label="Hours / Mo" value={`${hrs.toFixed(0)}h`} sub={`~$${Math.round(hrs*12*75).toLocaleString()}/yr`}/>
            <Metric label="Flips" value={scores.reduce((a,s)=>a+(s.flipCount||0),0)} sub="Pass/Fail switches"/>
            <Metric label="Avg Score" value={Math.round(scores.filter(s=>s.flakinessScore>0).reduce((a,s)=>a+s.flakinessScore,0)/Math.max(totalFlaky,1))} sub="Across flaky tests"/>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:24 }}>
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:6, padding:18 }}>
            <div style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>Distribution</div>
            <DistBar dist={dist}/>
          </div>
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:6, padding:18 }}>
            <div style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>Health — 30 days</div>
            <Chart data={trend} dk="health"/>
          </div>
        </div>

        <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:6, padding:18, marginBottom:24 }}>
          <div style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>Root Causes</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {rcStats.map(([c,n])=>(<div key={c} style={{ display:"flex", alignItems:"center", gap:7, padding:"6px 12px", background:T.accentFaint, borderRadius:4, border:`1px solid ${T.border}` }}>
              <span style={{ fontFamily:T.mono, fontSize:9, color:T.accent, textTransform:"uppercase", letterSpacing:1, fontWeight:600 }}>{ROOT_CAUSES[c]?.tag}</span>
              <span style={{ fontFamily:T.mono, fontSize:12, color:T.text, fontWeight:600 }}>{n}</span>
            </div>))}
          </div>
        </div>

        <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:6, padding:18 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ fontFamily:T.mono, fontSize:9, color:T.danger, textTransform:"uppercase", letterSpacing:1.5, opacity:0.75 }}>Top Toxic Tests</div>
            <button onClick={()=>{setPage("tests");setFilter("toxic");}} style={{ padding:"3px 10px", borderRadius:3, border:`1px solid ${T.border}`, background:"transparent", color:T.textMuted, fontSize:10, cursor:"pointer", fontFamily:T.mono }}>View all</button>
          </div>
          {scores.filter(s=>s.category==="toxic").slice(0,5).map(t=>(<div key={t.id} onClick={()=>nav(t.id)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 8px", borderRadius:4, cursor:"pointer", transition:"background 0.1s" }} onMouseEnter={e=>rh(e,true)} onMouseLeave={e=>rh(e,false)}>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontFamily:T.mono, fontSize:11.5, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", marginBottom:3 }}>{t.name}</div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, textTransform:"uppercase", letterSpacing:1 }}>{ROOT_CAUSES[t.rootCause]?.tag||"—"}</span>
                <Dots runs={t.last10}/>
              </div>
            </div>
            <div style={{ fontFamily:T.mono, fontSize:16, fontWeight:700, color:T.text, minWidth:40, textAlign:"right" }}>{t.flakinessScore}</div>
          </div>))}
        </div>
      </div>)}

      {/* Tests */}
      {page==="tests" && (<div style={{ animation:"fadeIn 0.3s ease-out" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
          <div><h1 style={{ fontFamily:T.mono, fontSize:18, fontWeight:700 }}>Tests</h1><p style={{ color:T.textFaint, fontSize:12 }}>{filtered.length} tests</p></div>
          <div style={{ display:"flex", gap:3 }}>
            {[{id:"all",l:"All",c:scores.length},{id:"toxic",l:"Toxic",c:dist.toxic},{id:"highly_flaky",l:"High",c:dist.highly_flaky},{id:"occasionally_flaky",l:"Occ",c:dist.occasionally_flaky},{id:"stable",l:"Stable",c:dist.stable}].map(f=>(<button key={f.id} onClick={()=>setFilter(f.id)} style={{ padding:"4px 10px", borderRadius:3, border:"none", cursor:"pointer", fontFamily:T.mono, fontSize:10, background:filter===f.id?T.accentFaint:"transparent", color:filter===f.id?T.accent:T.textMuted }}>{f.l} ({f.c})</button>))}
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 50px 90px 90px 65px 45px", padding:"7px 12px", borderBottom:`1px solid ${T.border}` }}>
          {["Test","Score","Status","Last 10","Cause","Fix"].map(h=>(<span key={h} style={{ fontFamily:T.mono, fontSize:8, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5 }}>{h}</span>))}
        </div>
        <div style={{ border:`1px solid ${T.border}`, borderTop:"none", borderRadius:"0 0 5px 5px", overflow:"hidden" }}>
          {filtered.slice(0,60).map(t=>(<div key={t.id} onClick={()=>nav(t.id)} style={{ display:"grid", gridTemplateColumns:"1fr 50px 90px 90px 65px 45px", padding:"9px 12px", cursor:"pointer", alignItems:"center", borderBottom:`1px solid ${T.border}`, transition:"background 0.1s" }} onMouseEnter={e=>rh(e,true)} onMouseLeave={e=>rh(e,false)}>
            <span style={{ fontFamily:T.mono, fontSize:11, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", paddingRight:8, opacity:t.flakinessScore>50?1:0.6 }}>{t.name}</span>
            <span style={{ fontFamily:T.mono, fontSize:12, fontWeight:700, color:T.text, opacity:t.flakinessScore===0?0.2:Math.min(1,0.3+t.flakinessScore/100) }}>{t.flakinessScore}</span>
            <Badge category={t.category}/>
            <Dots runs={t.last10}/>
            <span style={{ fontFamily:T.mono, fontSize:8, color:T.textMuted, textTransform:"uppercase", letterSpacing:0.5 }}>{t.rootCause!=="none"?ROOT_CAUSES[t.rootCause]?.tag:"—"}</span>
            <span>{t.code&&t.fix?<span style={{ padding:"2px 6px", borderRadius:2, background:T.accentFaint, color:T.accent, fontSize:8, fontWeight:600, fontFamily:T.mono }}>RX</span>:null}</span>
          </div>))}
        </div>
        {filtered.length>60 && <div style={{ textAlign:"center", padding:12, color:T.textFaint, fontSize:11, fontFamily:T.mono }}>Showing 60 of {filtered.length}</div>}
      </div>)}

      {/* Detail */}
      {page==="detail"&&sel&&(<div style={{ animation:"slideUp 0.2s ease-out" }}>
        <button onClick={()=>setPage("tests")} style={{ background:"none", border:"none", color:T.textMuted, fontSize:11, cursor:"pointer", fontFamily:T.mono, padding:0, marginBottom:16 }}>← Back</button>

        <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:22, marginBottom:18 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}><Badge category={sel.category}/><span style={{ fontFamily:T.mono, fontSize:10, color:T.textFaint }}>{sel.file}</span></div>
              <h2 style={{ fontFamily:T.mono, fontSize:14, fontWeight:600, color:T.text, lineHeight:1.4 }}>{sel.name}</h2>
            </div>
            <div style={{ textAlign:"center", minWidth:60 }}>
              <div style={{ fontFamily:T.mono, fontSize:28, fontWeight:700, color:T.text }}>{sel.flakinessScore}</div>
              <div style={{ fontFamily:T.mono, fontSize:8, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5 }}>Score</div>
            </div>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
            {[{l:"Pass Rate",v:`${(100-sel.failRate).toFixed(1)}%`},{l:"Flips",v:sel.flipCount},{l:"Runs",v:sel.totalRuns||30},{l:"Last 10",custom:<Dots runs={sel.last10}/>}].map((m,i)=>(<div key={i} style={{ padding:"8px 10px", background:T.accentFaint, borderRadius:4 }}>
              <div style={{ fontFamily:T.mono, fontSize:8, color:T.textFaint, textTransform:"uppercase", letterSpacing:1.5, marginBottom:3 }}>{m.l}</div>
              {m.custom||<div style={{ fontFamily:T.mono, fontSize:13, fontWeight:600, color:T.text }}>{m.v}</div>}
            </div>))}
          </div>
        </div>

        {sel.rootCause&&sel.rootCause!=="none"&&(<div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:22, marginBottom:18 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
            <span style={{ fontFamily:T.mono, fontSize:9, color:T.accent, textTransform:"uppercase", letterSpacing:2, fontWeight:600 }}>Diagnosis</span>
            <span style={{ fontFamily:T.mono, fontSize:10, color:T.textFaint }}>{ROOT_CAUSES[sel.rootCause]?.label} · {Math.min(95,70+Math.round(sel.flakeRate*30))}% confidence</span>
          </div>
          {sel.diagnosis&&<p style={{ fontSize:13, lineHeight:1.7, color:T.textMuted, marginBottom:12 }}>{sel.diagnosis}</p>}
          {sel.failMsg&&(<div style={{ background:"rgba(0,0,0,0.25)", borderRadius:4, padding:12, fontFamily:T.mono, fontSize:10.5, color:T.danger, opacity:0.7, whiteSpace:"pre-wrap", lineHeight:1.6, overflowX:"auto", border:`1px solid ${T.border}` }}>
            <div style={{ fontSize:8, color:T.textFaint, marginBottom:6, textTransform:"uppercase", letterSpacing:1.5 }}>Failure Output</div>{sel.failMsg}
          </div>)}
        </div>)}

        {sel.code&&sel.fix&&(<div style={{ marginBottom:18 }}>
          {!showFix ? (<button onClick={()=>setShowFix(true)} style={{ width:"100%", padding:"12px 18px", borderRadius:6, border:`1px solid ${T.accent}33`, background:T.accentFaint, color:T.accent, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:T.mono, transition:"all 0.15s" }} onMouseEnter={e=>{e.currentTarget.style.background=T.accentMuted;}} onMouseLeave={e=>{e.currentTarget.style.background=T.accentFaint;}}>View Prescription</button>)
          : (<div style={{ animation:"slideUp 0.2s ease-out" }}>
            <div style={{ fontFamily:T.mono, fontSize:9, color:T.accent, textTransform:"uppercase", letterSpacing:2, fontWeight:600, marginBottom:10 }}>Prescription</div>
            <Diff original={sel.code} fixed={sel.fix}/>
          </div>)}
        </div>)}

        {sel.category==="stable"&&(<div style={{ background:T.accentFaint, border:`1px solid ${T.accent}22`, borderRadius:8, padding:24, textAlign:"center" }}>
          <div style={{ fontFamily:T.mono, fontSize:13, color:T.accent, marginBottom:4 }}>Clean Bill of Health</div>
          <p style={{ color:T.textMuted, fontSize:12 }}>Passed consistently across all 30 runs.</p>
        </div>)}
      </div>)}

      {/* Upload */}
      {page==="upload"&&(<div style={{ animation:"fadeIn 0.3s ease-out" }}>
        <h1 style={{ fontFamily:T.mono, fontSize:18, fontWeight:700, marginBottom:4 }}>Upload Reports</h1>
        <p style={{ color:T.textFaint, fontSize:12, marginBottom:24 }}>JUnit XML or Allure JSON</p>
        {!upload&&(<div onDragOver={e=>{e.preventDefault();setUpload("drag");}} onDragLeave={()=>setUpload(null)} onDrop={e=>{e.preventDefault();setUpload("done");}} onClick={()=>setUpload("done")} style={{ border:`2px dashed ${T.border}`, borderRadius:8, padding:48, textAlign:"center", cursor:"pointer", background:T.surface, transition:"all 0.15s" }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T.borderHover;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;}}>
          <div style={{ fontFamily:T.mono, fontSize:13, color:T.text, marginBottom:4 }}>Drop files here or click to browse</div>
          <div style={{ color:T.textFaint, fontSize:11 }}>Supports bulk upload</div>
        </div>)}
        {upload==="drag"&&(<div style={{ border:`2px dashed ${T.accent}44`, borderRadius:8, padding:48, textAlign:"center", background:T.accentFaint }} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setUpload(null)} onDrop={e=>{e.preventDefault();setUpload("done");}}>
          <div style={{ fontFamily:T.mono, fontSize:13, color:T.accent }}>Drop to upload</div>
        </div>)}
        {upload==="done"&&(<div style={{ animation:"slideUp 0.2s ease-out" }}>
          <div style={{ background:T.accentFaint, border:`1px solid ${T.accent}22`, borderRadius:6, padding:14, marginBottom:16 }}>
            <div style={{ fontFamily:T.mono, fontSize:12, color:T.accent }}>5 reports uploaded</div>
            <div style={{ fontSize:11, color:T.textMuted }}>120 tests parsed across 5 runs</div>
          </div>
          <button onClick={()=>setPage("dashboard")} style={{ padding:"8px 16px", borderRadius:5, border:"none", cursor:"pointer", background:T.accentFaint, color:T.accent, fontFamily:T.mono, fontSize:12, fontWeight:600 }}>View Dashboard</button>
        </div>)}
        <div style={{ marginTop:32 }}>
          <div style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint, marginBottom:10, textTransform:"uppercase", letterSpacing:1.5 }}>Sample Reports</div>
          <div style={{ display:"flex", gap:6 }}>
            {[1,2,3,4,5].map(n=>(<div key={n} onClick={()=>setUpload("done")} style={{ padding:"12px 14px", borderRadius:5, cursor:"pointer", background:T.surface, border:`1px solid ${T.border}`, textAlign:"center", flex:1, transition:"all 0.1s" }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T.borderHover;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;}}>
              <div style={{ fontFamily:T.mono, fontSize:10, color:T.text }}>run_{String(n).padStart(2,"0")}.xml</div>
            </div>))}
          </div>
        </div>
      </div>)}
    </main>

    <footer style={{ padding:"16px 24px", borderTop:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", marginTop:32 }}>
      <span style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint }}>FlakyDoctor v1.0</span>
      <span style={{ fontFamily:T.mono, fontSize:9, color:T.textFaint }}>{scores.length} tests · 30 runs · {totalFlaky} flaky</span>
    </footer>
  </div>);
}
