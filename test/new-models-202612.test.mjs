import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));

test('MiniMax H3 Control extends video_to_video without displacing existing models', () => {
  const schema = read('schemas/tools/video_to_video.schema.json');
  assert.equal(schema.properties.videoModel.enum.at(-1), 'minimax-h3-control');
  assert.ok(schema.properties.controlMode.enum.includes('hed'));
  assert.ok(schema.properties.controlMode.enum.includes('mlsd'));
  for (const key of ['controlStrength', 'controlVideoIndex', 'maskVideoIndex', 'preprocess', 'guidanceStart', 'guidanceEnd', 'preserveUnmasked']) {
    assert.ok(schema.properties[key], `missing ${key}`);
  }
});

test('Seed TTS 3.0 extends generate_speech while keeping Qwen3-TTS default and staying compact', () => {
  const raw = readFileSync(new URL('../schemas/tools/generate_speech.schema.json', import.meta.url), 'utf8');
  assert.ok(Buffer.byteLength(raw, 'utf8') <= 7019, `generate_speech grew past 7019 B (${Buffer.byteLength(raw, 'utf8')} B)`);
  const schema = JSON.parse(raw);
  assert.deepEqual(schema.properties.model.enum, ['voice', 'clone', 'design', 'seed-tts']);
  assert.equal(schema.properties.voice.enum, undefined);
  assert.equal(schema.properties.language.enum, undefined);
  assert.ok(schema.properties.outputFormat.enum.includes('ogg'));
  for (const key of ['speechDelivery', 'speechCaptions', 'privateVoiceId', 'inputFormat']) {
    assert.ok(schema.properties[key], `missing ${key}`);
  }
  assert.ok(schema.properties.prompt.description.includes('[whispering]'), 'must cite valid [whispering] tag');
  assert.ok(!schema.properties.prompt.description.includes('[whispers]'), 'must not cite invalid [whispers] tag');
});

test('SAM 3.1 Video (segment_video) and Seed Audio 1.5 (generate_audio) are registered in manifests and enums', () => {
  const names = read('enums/tool-names.json');
  const audioSchema = read('schemas/tools/generate_audio.schema.json');
  assert.equal(audioSchema.properties.maxBilledSeconds.maximum, 2160);
  for (const toolName of ['segment_video', 'generate_audio']) {
    for (const key of ['all', 'hosted']) {
      assert.equal(names[key].filter(n => n === toolName).length, 1);
    }
    const schema = read(`schemas/tools/${toolName}.schema.json`);
    for (const manifest of ['generation-tools', 'openai-tools']) {
      const data = read(`manifests/${manifest}.json`);
      if (data.schemaRefs) assert.equal(data.schemaRefs[toolName], `../schemas/tools/${toolName}.schema.json`);
      const entry = data.tools.find(t => t.function.name === toolName);
      assert.ok(entry, `${toolName} missing from ${manifest}`);
      assert.equal(entry.function.description, schema.description);
      assert.deepEqual(entry.function.parameters.properties, schema.properties);
    }
  }
});
