import { config } from 'dotenv';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const files = {
  development: 'src/generated/environment.ts',
  production: 'src/generated/environment.production.ts',
};
const address = /^(https?:\/\/[^/\s]+)?(\/[^/\s]+)+$/;

mkdirSync('src/generated', { recursive: true });

for (const [mode, file] of Object.entries(files)) {
  const settings = mode === process.argv[2] ? { ...process.env } : {};
  config({ path: `.env.${mode}`, processEnv: settings, quiet: true });

  if (!address.test(settings.API_URL)) {
    console.error(
      `API_URL in .env.${mode} must look like http://localhost:8080/api/v1 or /api/v1, without a slash at the end.`,
    );
    process.exit(1);
  }

  const code = `export const environment = ${JSON.stringify({ server: settings.API_URL })};\n`;
  if (!existsSync(file) || readFileSync(file, 'utf8') !== code) writeFileSync(file, code);
}
