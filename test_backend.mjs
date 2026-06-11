console.log('=== Testing backend modules step by step ===\n');

const steps = [
  { name: 'Step 1: Import express & cors', test: () => {
    import('express');
    import('cors');
    return true;
  }},
  { name: 'Step 2: Import database config', test: async () => {
    const m = await import('./api/config/database.js');
    console.log('   -> exports:', Object.keys(m));
    return true;
  }},
  { name: 'Step 3: Import similarity utils', test: async () => {
    const m = await import('./api/utils/similarity.js');
    console.log('   -> exports:', Object.keys(m));
    const sim = m.calculateSimilarity('今天天气很好', '今天天气不错');
    console.log('   -> similarity test:', sim, '%');
    return true;
  }},
  { name: 'Step 4: Import sensitive filter', test: async () => {
    const m = await import('./api/utils/sensitiveFilter.js');
    console.log('   -> exports:', Object.keys(m));
    const result = m.sensitiveFilter.check('这是一个测试广告内容');
    console.log('   -> filter test:', result);
    return true;
  }},
  { name: 'Step 5: Import style engine', test: async () => {
    const m = await import('./api/services/styleEngine.js');
    console.log('   -> exports:', Object.keys(m));
    const r = m.styleEngine.applyStyle('这产品很好用', 'lively');
    console.log('   -> style test:', r);
    return true;
  }},
  { name: 'Step 6: Import cache service', test: async () => {
    const m = await import('./api/services/cacheService.js');
    console.log('   -> exports:', Object.keys(m));
    return true;
  }},
  { name: 'Step 7: Import NLP service', test: async () => {
    const m = await import('./api/services/nlpService.js');
    console.log('   -> exports:', Object.keys(m));
    return true;
  }},
];

(async () => {
  for (const step of steps) {
    process.stdout.write(step.name + ' ... ');
    try {
      await step.test();
      process.stdout.write('OK\n');
    } catch (e) {
      const err = e;
      process.stdout.write('FAIL!\n');
      console.error('   ERROR:', err.message);
      console.error('   STACK:', err.stack ? String(err.stack).split('\n').slice(0, 3).join('\n') : '');
      process.exit(1);
    }
  }
  console.log('\n=== ALL MODULE TESTS PASSED ===');
  process.exit(0);
})();
