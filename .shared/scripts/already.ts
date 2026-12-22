// Before a stage builds on or merges a change: was its pull request already merged? The rule
// is `.shared/merged.ts`. The land stage then ends `landed` with that merge, and the build
// stage ends `merged`, which starts the land stage.
//
// Inputs: `change`, where the change is proposed (empty: nothing is read); `onto`, the
// landing branch. Writes the item's merge record when it finds one, nothing else.
import { emit, input } from 'archon:script';
import { readMerged } from '../merged.ts';

const change = input('change').trim();
emit({ change, ...readMerged(change, input('onto').trim()) });
