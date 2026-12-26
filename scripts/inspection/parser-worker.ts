import {parentPort} from 'node:worker_threads';
import {Budget, Failure} from './report.ts';
import {decodeEvidence} from './selection.ts';

// Share the expansion budget across all documents in this invocation.
const budget = new Budget();
parentPort!.on('message', async ({path, data, code}) => {
  try {
    parentPort!.postMessage({value: await decodeEvidence(path, data, budget, code)});
  } catch (error) {
    parentPort!.postMessage({error: error instanceof Failure ? error.code : 'READER_UNAVAILABLE'});
  }
});
