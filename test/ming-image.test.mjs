import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('Ming transparency is optional and available on image generation across manifests', () => {
  const schema = read('schemas/tools/generate_image.schema.json');
  for (const name of ['openai-tools', 'generation-tools']) {
    const tools = read(`manifests/${name}.json`).tools;
    const generate = tools.find(tool => tool.function.name === 'generate_image').function.parameters;
    for (const params of [generate, schema]) {
      assert.ok(params.properties.model.enum.includes('ming-image-design'));
      assert.equal(params.properties.transparentBackground.type, 'boolean');
      assert.equal(params.properties.transparentBackground.default, undefined);
      assert.ok(!params.required.includes('transparentBackground'));
    }
    assert.deepEqual(generate.properties.transparentBackground, schema.properties.transparentBackground);
    assert.ok(tools.filter(t => t.function.name !== 'generate_image')
      .every(t => !t.function.parameters.properties.transparentBackground));
  }
});
