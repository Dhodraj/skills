// Revideo sends usage events to PostHog unless this is set; it reads it at send time.
process.env.DISABLE_TELEMETRY = 'true';
import {homedir} from 'os';
import {renderVideo} from '@revideo/renderer';

const out = 'breaks.mp4';
const t0 = Date.now();
const file = await renderVideo({
  projectFile: './src/project-breaks.tsx',
  settings: {
    outFile: out,
    logProgress: true,
    puppeteer: {
      executablePath: homedir() + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell',
      args: ['--no-sandbox'],
    },
  },
});
console.log(`Rendered ${file} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
