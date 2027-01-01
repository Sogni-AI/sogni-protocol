import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('HappyWan, HappyWan Prime, and Uncensored variants extend video generation schemas and stay synced across manifests', () => {
  const generateVideo = read('schemas/tools/generate_video.schema.json');
  assert.ok(generateVideo.properties.videoModel.enum.includes('happywan'));
  assert.ok(generateVideo.properties.videoModel.enum.includes('happywan-prime'));
  assert.ok(generateVideo.properties.videoModel.enum.includes('happywan-uncensored'));
  assert.ok(generateVideo.properties.videoModel.enum.includes('happywan-prime-uncensored'));
  assert.equal(generateVideo.properties.duration.minimum, 2);
  assert.match(generateVideo.properties.duration.description, /HappyWan.*2-45s/);
  assert.ok(generateVideo.properties.ratio.enum.includes('21:9'));
  assert.deepEqual(generateVideo.properties.referenceTaskType.enum, ['reference', 'edit', 'extend']);
  assert.ok(!generateVideo.required.includes('referenceTaskType'));
  assert.match(generateVideo.properties.referenceTaskType.description, /reference videos only/i);
  assert.match(generateVideo.properties.referenceTaskType.description, /no reference images or audio/i);
  assert.match(generateVideo.properties.videoModel.description, /happywan/);
  assert.match(generateVideo.properties.videoModel.description, /happywan-prime/);
  assert.match(generateVideo.properties.videoModel.description, /happywan-uncensored/);
  assert.match(generateVideo.properties.videoModel.description, /happywan-prime-uncensored/);
  assert.doesNotMatch(generateVideo.properties.videoModel.description, /MioRouter|mtree|Strawberry1\.0/i);
  assert.match(generateVideo.properties.videoModel.description, /50 images/);
  assert.match(generateVideo.properties.videoModel.description, /Image 1\/Video 1\/Audio 1/);
  assert.match(generateVideo.properties.outputFormat.description, /HappyWan/);
  assert.match(generateVideo.properties.returnLastFrame.description, /HappyWan/);

  const animatePhoto = read('schemas/tools/animate_photo.schema.json');
  assert.deepEqual(animatePhoto.properties.outputFormat.enum, ['mp4', 'mov']);
  assert.equal(animatePhoto.properties.returnLastFrame.type, 'boolean');

  const videoToVideo = read('schemas/tools/video_to_video.schema.json');
  assert.equal(videoToVideo.properties.duration.maximum, 45);
  assert.match(videoToVideo.properties.outputFormat.description, /HappyWan/);
  assert.match(videoToVideo.properties.returnLastFrame.description, /HappyWan/);

  const extendVideo = read('schemas/tools/extend_video.schema.json');
  assert.equal(extendVideo.properties.duration.maximum, 45);
  assert.match(extendVideo.properties.videoModel.description, /forward, backward, and bidirectional/);
  assert.deepEqual(extendVideo.properties.outputFormat.enum, ['mp4', 'mov']);
  assert.equal(extendVideo.properties.returnLastFrame.type, 'boolean');
  assert.equal(extendVideo.properties.generateAudio.type, 'boolean');

  const promptDoc = read('prompts/tools/generate_video.json');
  assert.match(promptDoc.baseDescription, /happywan/);
  assert.match(promptDoc.baseDescription, /happywan-prime/);
  assert.match(promptDoc.baseDescription, /happywan-uncensored/);
  assert.match(promptDoc.baseDescription, /happywan-prime-uncensored/);
  assert.ok(promptDoc.parameterDocs.referenceTaskType);
  assert.match(promptDoc.parameterDocs.referenceTaskType, /reference videos only/i);
  assert.match(promptDoc.parameterDocs.referenceTaskType, /no reference images or audio/i);

  for (const toolName of [
    'generate_video',
    'animate_photo',
    'sound_to_video',
    'video_to_video',
    'extend_video',
    'replace_video_segment'
  ]) {
    const schema = read(`schemas/tools/${toolName}.schema.json`);
    assert.ok(schema.properties.videoModel.enum.includes('happywan'), `${toolName} missing happywan`);
    assert.ok(schema.properties.videoModel.enum.includes('happywan-prime'), `${toolName} missing happywan-prime`);
    assert.ok(schema.properties.videoModel.enum.includes('happywan-uncensored'), `${toolName} missing happywan-uncensored`);
    assert.ok(schema.properties.videoModel.enum.includes('happywan-prime-uncensored'), `${toolName} missing happywan-prime-uncensored`);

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
