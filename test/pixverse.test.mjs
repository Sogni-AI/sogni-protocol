import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('PixVerse V7 is offered only for text, Fusion and one opening frame', () => {
  for (const name of ['generate_video', 'animate_photo', 'sound_to_video', 'video_to_video', 'extend_video', 'replace_video_segment']) {
    const schema = read(`schemas/tools/${name}.schema.json`);
    const supported = ['generate_video', 'animate_photo'].includes(name);
    const { videoModel, duration, ratio } = schema.properties;
    assert.equal(videoModel.enum.includes('pixverse-v7'), supported, name);
    if (supported) {
      assert.match(videoModel.description, /pixverse-v7.*3-60s.*24 fps/);
      assert.equal(duration.maximum, 60);
      assert.ok(ratio.enum.includes('3:2') && ratio.enum.includes('2:3'));
      const prompt = read(`prompts/tools/${name}.json`);
      assert.match(prompt.baseDescription, /pixverse-v7/);
      assert.match(prompt.baseDescription, name === 'generate_video' ? /30 images, 5 videos and 5 audio/ : /one opening image/);
    }
    for (const manifest of ['generation-tools', 'openai-tools']) {
      const entry = read(`manifests/${manifest}.json`).tools.find(t => t.function.name === name);
      assert.equal(entry.function.description, schema.description);
      assert.deepEqual(entry.function.parameters.properties, schema.properties);
    }
  }
});
