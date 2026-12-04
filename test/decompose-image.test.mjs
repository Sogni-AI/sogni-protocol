import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));
const schema = read('schemas/tools/decompose_image.schema.json');
const name = 'decompose_image';

test('layer decomposition is a separate hosted tool with the original-image selectors', () => {
  const original = read('schemas/tools/segment_image.schema.json');
  for (const key of ['sourceImageIndex', 'source_image_url']) {
    assert.deepEqual(schema.properties[key], original.properties[key]);
  }
  assert.deepEqual(schema.properties.model.enum, ['ming-image-design-layer']);
  assert.deepEqual(schema.properties.mode.enum, ['general', 'rigging', 'boxes']);
  assert.deepEqual(schema.then.required, ['layers']);
  const names = read('enums/tool-names.json');
  for (const key of ['all', 'hosted']) assert.equal(names[key].filter(n => n === name).length, 1);
  for (const manifest of ['generation-tools', 'openai-tools']) {
    const { tools, schemaRefs } = read(`manifests/${manifest}.json`);
    if (schemaRefs) assert.equal(schemaRefs[name], '../schemas/tools/decompose_image.schema.json');
    const entry = tools.find(t => t.function.name === name);
    assert.ok(entry, `${name} missing from ${manifest}`);
    const definition = entry.function;
    assert.equal(definition.name, name);
    assert.equal(definition.description, schema.description);
    for (const [key, value] of Object.entries(definition.parameters)) {
      assert.deepEqual(value, schema[key]);
    }
    assert.ok(!tools.filter(t => t.function.name !== name).some(t => t.function.parameters.properties.model?.enum?.includes('ming-image-design-layer')));
  }
});

test('only indexed layer artifacts require both frame and stacking coordinates', () => {
  const ref = read('schemas/events/artifact-reference.schema.json');
  assert.deepEqual(ref.required, ['id', 'kind', 'url']);
  assert.deepEqual(ref.properties.role.enum, ['composite', 'layer']);
  assert.deepEqual(ref.dependentSchemas.role.required, ['projectId', 'imgID']);
  assert.deepEqual(ref.dependentSchemas.role.then.required, ['index', 'zIndex']);
  for (const key of ['index', 'zIndex']) assert.deepEqual(ref.properties[key], { type: 'integer', minimum: 1 });
});
