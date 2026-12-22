import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

const SEEDANCE_26_SELECTORS = [
  'seedance2-6',
  'seedance2-6-flash',
  'seedance2-6-flash-uncensored',
  'seedance2-6-uncensored'
];

test('protocolVersion includes the Seedance 2.6 selectors introduced in 8.7.0', () => {
  const [major, minor] = read('version.json').protocolVersion.split('.').map(Number);
  assert.ok(major > 8 || (major === 8 && minor >= 7));
});

test('Seedance 2.6 family registers canonical reference limits in catalogs/seedance-reference-limits.json', () => {
  const catalog = read('catalogs/seedance-reference-limits.json');
  assert.deepEqual(catalog.perModel['seedance-2-6'], {
    images: 30,
    videos: 10,
    audios: 10,
    assets: 50
  });
  assert.deepEqual(catalog.perModel['seedance-2-6-uncensored'], {
    images: 30,
    videos: 10,
    audios: 10,
    assets: 50
  });
  assert.deepEqual(catalog.perModel['seedance-2-6-flash'], {
    images: 10,
    videos: 5,
    audios: 5,
    assets: 20
  });
  assert.deepEqual(catalog.perModel['seedance-2-6-flash-uncensored'], {
    images: 10,
    videos: 5,
    audios: 5,
    assets: 20
  });
});

test('Seedance 2.6 shares the 2.5 tool guidance for one-call 30s clips, exports and the animate_photo exclusion', () => {
  const animatePhoto = read('schemas/tools/animate_photo.schema.json');
  assert.match(animatePhoto.description, /seedance2-5-uncensored, or any Seedance 2\.6 selector\./);
  assert.match(animatePhoto.properties.outputFormat.description, /Seedance 2\.6/);
  assert.match(animatePhoto.properties.returnLastFrame.description, /Seedance 2\.6/);
  assert.match(read('schemas/tools/generate_video.schema.json').description, /4-30s on seedance2-5, seedance2-5-uncensored and Seedance 2\.6/);
  assert.match(read('schemas/tools/sound_to_video.schema.json').description, /Seedance 2\.5\/2\.6 render up to 30s in one call/);

  for (const manifestName of ['generation-tools', 'openai-tools']) {
    const entry = read(`manifests/${manifestName}.json`).tools.find(t => t.function.name === 'animate_photo');
    assert.equal(entry.function.description, animatePhoto.description);
    assert.deepEqual(entry.function.parameters.properties, animatePhoto.properties);
  }
});

test('Seedance 2.6 family extends video tool schemas and stays synced across hosted manifests', () => {
  const generateVideo = read('schemas/tools/generate_video.schema.json');
  assert.match(generateVideo.properties.videoModel.description, /seedance2-6/);
  assert.match(generateVideo.properties.videoModel.description, /seedance2-6-uncensored/);
  assert.match(generateVideo.properties.videoModel.description, /seedance2-6-flash/);
  assert.match(generateVideo.properties.videoModel.description, /seedance2-6-flash-uncensored/);
  assert.match(generateVideo.properties.videoModel.description, /no 480p/i);
  assert.match(generateVideo.properties.videoModel.description, /Seedance 2\.6 Flash — 480p, 720p, or 1080p \(no 4K; default 720p\)/);
  assert.match(generateVideo.properties.targetResolution.description, /Seedance 2\.6 and 2\.6 Uncensored support 720p\/1080p\/4K/);
  assert.match(generateVideo.properties.targetResolution.description, /Seedance 2\.6 Flash and 2\.6 Flash Uncensored support 480p\/720p\/1080p \(no 4K\)/);
  assert.match(generateVideo.properties.outputFormat.description, /Seedance 2\.6/);
  assert.match(generateVideo.properties.returnLastFrame.description, /Seedance 2\.6/);

  for (const toolName of [
    'generate_video',
    'extend_video',
    'replace_video_segment',
    'sound_to_video',
    'video_to_video'
  ]) {
    const schema = read(`schemas/tools/${toolName}.schema.json`);
    for (const selector of SEEDANCE_26_SELECTORS) {
      assert.ok(schema.properties.videoModel.enum.includes(selector), `${toolName} missing ${selector}`);
    }

    for (const manifestName of ['generation-tools', 'openai-tools']) {
      const manifest = read(`manifests/${manifestName}.json`);
      const entry = manifest.tools.find(t => t.function.name === toolName);
      assert.ok(entry, `${toolName} missing from ${manifestName}`);
      assert.equal(entry.function.description, schema.description);
      assert.deepEqual(entry.function.parameters.properties, schema.properties);
      assert.deepEqual(entry.function.parameters.required, schema.required);
      assert.equal(entry.function.parameters.additionalProperties, schema.additionalProperties);
    }
  }
});
