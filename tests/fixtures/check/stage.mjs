import fs from 'node:fs';

const stage = process.argv[2];
fs.appendFileSync('stages.jsonl', `${JSON.stringify(stage)}\n`);
if (stage === process.env.MM_CHECK_FAIL_STAGE) {
  console.error(`ENV-04-T09 intentional failure: ${stage}`);
  process.exitCode = 1;
}
