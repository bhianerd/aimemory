// Development entrypoint: runs the CLI from source (used by `npm run dev`).
import { run } from '../src/cli.js';
run(process.argv.slice(2));
