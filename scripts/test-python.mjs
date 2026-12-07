import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const python = existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python3';
const result = spawnSync(
  python,
  ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py'],
  { stdio: 'inherit' },
);
process.exit(result.status ?? 1);
