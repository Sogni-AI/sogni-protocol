import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));

test('forecastCache extends MiniMax H3 Standard and Control video schemas and stays synced across hosted manifests', () => {
  for (const toolName of ['generate_video', 'animate_photo', 'video_to_video']) {
    const schema = read(`schemas/tools/${toolName}.schema.json`);
    const prop = schema.properties.forecastCache;
    assert.ok(prop, `${toolName} schema missing forecastCache`);
    assert.equal(prop.type, 'string');
    assert.deepEqual(prop.enum, ['off', 'conservative', 'standard']);
    assert.equal(schema.required.includes('forecastCache'), false, `${toolName} forecastCache must remain optional`);

    for (const manifestName of ['generation-tools', 'openai-tools']) {
      const manifest = read(`manifests/${manifestName}.json`);
      const entry = manifest.tools.find(t => t.function.name === toolName);
      assert.ok(entry, `${toolName} missing from ${manifestName}`);
      assert.deepEqual(entry.function.parameters.properties.forecastCache, prop);
      assert.deepEqual(entry.function.parameters.properties, schema.properties);
    }
  }
});
