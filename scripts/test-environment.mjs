import test from 'node:test';
import assert from 'node:assert/strict';
import { getPublicEnv } from '../src/lib/env/public.ts';

function withPublicEnv(values, check) {
  const names = ['NEXT_PUBLIC_APP_ENV', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  try {
    for (const name of names) process.env[name] = values[name];
    check();
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}
const key = 'sb_publishable_synthetic_test_key';
test('local public config accepts only loopback HTTP', () => {
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'local', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
    assert.equal(getPublicEnv().mode, 'local');
  });
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'local', NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
    assert.throws(getPublicEnv, /Local mode/);
  });
});
test('production public config accepts only Supabase Cloud HTTPS', () => {
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
    assert.equal(getPublicEnv().mode, 'production');
  });
  for (const url of ['http://127.0.0.1:54321', 'https://example.org', 'http://example.supabase.co']) {
    withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
      assert.throws(getPublicEnv, /Production mode/);
    });
  }
});
test('preview public config accepts only Supabase Cloud HTTPS', () => {
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'preview', NEXT_PUBLIC_SUPABASE_URL: 'https://preview.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
    assert.equal(getPublicEnv().mode, 'preview');
  });
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'preview', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
    assert.throws(getPublicEnv, /Preview mode/);
  });
});
test('placeholder keys and URL credentials are rejected', () => {
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'local', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'REPLACE_WITH_LOCAL_PUBLISHABLE_KEY' }, () => {
    assert.throws(getPublicEnv, /missing or invalid/);
  });
  withPublicEnv({ NEXT_PUBLIC_APP_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://user:pass@example.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, () => {
    assert.throws(getPublicEnv, /URL is invalid/);
  });
});
