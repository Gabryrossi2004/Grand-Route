import { defineConfig, devices } from "@playwright/test";

// Configurazione delle prove del sito (vedi docs/CONTROLLI.md). Si avviano con «npm run prove».
const dir = process.env.E2E_DIR!;

export default defineConfig({
  testDir: "./prove",
  outputDir: `${dir}/risultati`,
  globalTeardown: "./fine.ts",
  fullyParallel: true,
  workers: process.env.CI ? 4 : 3,
  // Nessun secondo tentativo: una prova che passa solo a volte va capita, non nascosta.
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["github"], ["html", { outputFolder: `${dir}/rapporto`, open: "never" }]] : [["list"]],
  use: {
    baseURL: process.env.E2E_SITE_URL,
    locale: "it-IT",
    timezoneId: "Europe/Rome",
    contextOptions: { reducedMotion: "reduce" },
    screenshot: "only-on-failure",
    actionTimeout: 10_000,
  },
  projects: [
    // Prima si entra davvero con ogni tipo di utente (moduli di accesso, codice compreso); le altre prove riusano quelle sessioni.
    { name: "accessi", testMatch: "accessi.setup.ts" },
    { name: "computer", testMatch: "*.spec.ts", dependencies: ["accessi"], use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 } } },
    { name: "telefono", testMatch: "pagine.spec.ts", dependencies: ["accessi"], use: { ...devices["Pixel 7"], viewport: { width: 375, height: 740 } } },
  ],
});
