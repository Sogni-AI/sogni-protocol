import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

const V2_SELECTORS = [
  'krea-identity-edit-v2',
  'krea-general-edit-v2',
  'dark-beast-krea2-identity-edit-v2',
  'dark-beast-krea2-general-edit-v2'
];

const LEGACY_SELECTORS = [
  'krea-identity-edit',
  'dark-beast-krea2-identity-edit'
];

const V2_MODEL_IDS = [
  'krea2_identity_edit_v2',
  'krea2_general_edit_v2',
  'dark_beast_krea2_identity_edit_v2',
  'dark_beast_krea2_general_edit_v2'
];

test('protocolVersion includes the Krea 2 Edit V2 selectors introduced in 8.6.0', () => {
  const [major, minor] = read('version.json').protocolVersion.split('.').map(Number);
  assert.ok(major > 8 || (major === 8 && minor >= 6));
});

test('edit_image schema and both hosted manifests expose all 4 V2 selectors alongside legacy v1.2 selectors', () => {
  const schema = read('schemas/tools/edit_image.schema.json');
  const genManifest = read('manifests/generation-tools.json');
  const openaiManifest = read('manifests/openai-tools.json');

  const targets = [
    ['schemas/tools/edit_image.schema.json', schema.properties.model, schema.properties.loras],
    [
      'manifests/generation-tools.json',
      genManifest.tools.find(t => t.function.name === 'edit_image').function.parameters.properties.model,
      genManifest.tools.find(t => t.function.name === 'edit_image').function.parameters.properties.loras
    ],
    [
      'manifests/openai-tools.json',
      openaiManifest.tools.find(t => t.function.name === 'edit_image').function.parameters.properties.model,
      openaiManifest.tools.find(t => t.function.name === 'edit_image').function.parameters.properties.loras
    ]
  ];

  for (const [label, modelProp, lorasProp] of targets) {
    for (const sel of [...LEGACY_SELECTORS, ...V2_SELECTORS]) {
      assert.ok(modelProp.enum.includes(sel), `${label}: missing model enum ${sel}`);
      assert.ok(modelProp.description.includes(sel), `${label}: model.description missing ${sel}`);
      assert.ok(lorasProp.description.includes(sel), `${label}: loras.description missing ${sel}`);
    }
    assert.match(modelProp.description, /REQUIRED IDENTITY DEFAULT: set "krea-identity-edit-v2"/, `${label}: identity default should promote krea-identity-edit-v2`);
    assert.match(modelProp.description, /GENERAL INSTRUCTION EDITS: use "krea-general-edit-v2"/, `${label}: general edits should promote krea-general-edit-v2`);
  }
});

test('generate_image schema and both hosted manifests list all 4 V2 model IDs in LoRA compatibility prose', () => {
  const schema = read('schemas/tools/generate_image.schema.json');
  const genManifest = read('manifests/generation-tools.json');
  const openaiManifest = read('manifests/openai-tools.json');

  const lorasDescriptions = [
    ['schemas/tools/generate_image.schema.json', schema.properties.loras.description],
    ['manifests/generation-tools.json', genManifest.tools.find(t => t.function.name === 'generate_image').function.parameters.properties.loras.description],
    ['manifests/openai-tools.json', openaiManifest.tools.find(t => t.function.name === 'generate_image').function.parameters.properties.loras.description]
  ];

  for (const [label, desc] of lorasDescriptions) {
    for (const id of [...V2_MODEL_IDS, 'krea2_identity_edit_v1_2', 'dark_beast_krea2_identity_edit_v1_2']) {
      assert.ok(desc.includes(id), `${label}: generate_image loras description missing ${id}`);
    }
  }
});

test('prompts/tools/edit_image.json promotes V2 selectors and retains legacy v1.2 selectors', () => {
  const prompt = read('prompts/tools/edit_image.json');
  for (const sel of [...LEGACY_SELECTORS, ...V2_SELECTORS]) {
    assert.ok(prompt.baseDescription.includes(sel), `prompts/tools/edit_image.json missing ${sel}`);
  }
});
