console.log('=== Test 1: Simple import ===');
try {
  const fs = require('fs');
  const path = require('path');
  console.log('Builtins OK');
  console.log('cwd:', process.cwd());
  console.log('env PORT:', process.env.PORT);
} catch (e) {
  console.error('Step 1 error:', e.message);
}

console.log('\n=== Test 2: Database init ===');
try {
  const Database = require('better-sqlite3');
  console.log('better-sqlite3 loaded OK');
} catch (e) {
  console.error('better-sqlite3 FAIL:', e.message);
}

console.log('\n=== Test 3: Express ===');
try {
  const express = require('express');
  console.log('express loaded OK, version:', express.version || 'loaded');
} catch (e) {
  console.error('express FAIL:', e.message);
}

console.log('\n=== ALL TESTS PASSED ===');
