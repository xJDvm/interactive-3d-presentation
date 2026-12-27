/** Before deploying: avoids publishing the example thinking it is your story. */
import { existsSync } from 'node:fs';

if (!existsSync('private/content.ts') && !process.env.PUBLISH_EXAMPLE) {
  console.error('private/content.ts does not exist, so the example would be published.\n- To publish your story: npm run private, edit it and try again.\n- To publish the example on purpose: PUBLISH_EXAMPLE=1 npm run deploy');
  process.exit(1);
}
