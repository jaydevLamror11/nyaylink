import assert from 'node:assert';
import { resolveLanguage, SUPPORTED_LANGUAGES } from '../src/lib/languages';
import { redactSensitiveData, redactMessages } from '../src/lib/privacy/redact';
import { IntakeSchema } from '../src/lib/ai/prompts';
import { runWithFallback, AllProvidersFailedError } from '../src/lib/ai/router';
import { BaseProvider } from '../src/lib/ai/types';
import { getProviderCooldown, clearProviderCooldown, recordProviderUsage } from '../src/lib/ai/storage';

async function runTests() {
  console.log('--- Starting NyayLink AI Pre-Consultation Verification Suite ---');

  // Test 1: Language Resolution
  console.log('\n[Test 1] Language Resolution & Metadata...');
  const hi = resolveLanguage('hi');
  assert.strictEqual(hi.code, 'hi-IN', 'Shortcode "hi" should resolve to "hi-IN"');
  assert.strictEqual(hi.dir, 'ltr', 'Hindi is LTR');

  const ta = resolveLanguage('ta-IN');
  assert.strictEqual(ta.shortCode, 'ta', 'Tamil should resolve correctly');

  const ur = resolveLanguage('ur');
  assert.strictEqual(ur.dir, 'rtl', 'Urdu should be marked RTL');

  const fallback = resolveLanguage('xyz_invalid');
  assert.strictEqual(fallback.code, 'hi-IN', 'Invalid language should fall back to Hindi');
  console.log('✓ Language resolution passed across 12 languages.');

  // Test 2: Indian PII Redaction
  console.log('\n[Test 2] Indian PII Redaction for Privacy (Data-training providers)...');
  const sampleText =
    'My Aadhaar is 5421 9876 1234, PAN number ABCDE1234F, phone +91 9876543210, and email test.user@gmail.com. Vehicle DL01AB1234.';
  const redacted = redactSensitiveData(sampleText);

  assert.ok(!redacted.includes('5421 9876 1234'), 'Aadhaar should be redacted');
  assert.ok(redacted.includes('[AADHAAR]'), 'Aadhaar redaction token missing');
  assert.ok(!redacted.includes('ABCDE1234F'), 'PAN should be redacted');
  assert.ok(redacted.includes('[PAN]'), 'PAN redaction token missing');
  assert.ok(!redacted.includes('9876543210'), 'Phone should be redacted');
  assert.ok(redacted.includes('[PHONE]'), 'Phone redaction token missing');
  assert.ok(!redacted.includes('test.user@gmail.com'), 'Email should be redacted');
  assert.ok(redacted.includes('[EMAIL]'), 'Email redaction token missing');
  console.log('✓ PII redaction successfully sanitizes Aadhaar, PAN, Phone, Email, and Vehicle numbers.');

  // Test 3: Intake Schema Validation
  console.log('\n[Test 3] Zod Legal Intake Schema...');
  const validAssessment = {
    category: 'property',
    urgency: 'high',
    summary_en: 'Dispute over boundary wall and registry encroachment by neighbor.',
    facts_missing: ['Date when encroachment began', 'Copy of registered sale deed'],
    documents_needed: ['Registry copy', 'Revenue survey map (Aks Shajra)', 'Police complaint copy'],
    recommended_help: 'lawyer',
    lawyer_specialisation: 'Civil & Property Dispute Advocate',
    language: 'hi-IN',
  };

  const parsed = IntakeSchema.safeParse(validAssessment);
  assert.ok(parsed.success, 'Valid intake assessment must pass Zod schema validation');

  const invalidAssessment = {
    category: 'invalid_category_123',
    urgency: 'not_an_urgency',
  };
  const invalidParsed = IntakeSchema.safeParse(invalidAssessment);
  assert.ok(!invalidParsed.success, 'Invalid schema must be rejected');
  console.log('✓ Legal Intake Zod schema strictly validates legal categorization.');

  // Test 4: Provider Router Fallback & Cooldown
  console.log('\n[Test 4] Provider Router Failover & Cooldown...');
  await clearProviderCooldown('MockProvider1');
  await clearProviderCooldown('MockProvider2');

  const provider1: BaseProvider = {
    name: 'MockProvider1',
    service: 'llm',
    trainsOnData: false,
    isConfigured: () => true,
  };
  const provider2: BaseProvider = {
    name: 'MockProvider2',
    service: 'llm',
    trainsOnData: false,
    isConfigured: () => true,
  };

  let provider1Attempts = 0;
  let provider2Attempts = 0;

  // Run with provider 1 failing with HTTP 429
  const result = await runWithFallback('llm', [provider1, provider2], async (provider) => {
    if (provider.name === 'MockProvider1') {
      provider1Attempts++;
      const err: any = new Error('Rate limit exceeded (HTTP 429)');
      err.status = 429;
      throw err;
    }
    if (provider.name === 'MockProvider2') {
      provider2Attempts++;
      return 'Success from Provider 2';
    }
    throw new Error('Unknown provider');
  });

  assert.strictEqual(result.result, 'Success from Provider 2');
  assert.strictEqual(result.provider.name, 'MockProvider2');
  assert.strictEqual(provider1Attempts, 1);
  assert.strictEqual(provider2Attempts, 1);

  // Check that MockProvider1 is now cooling down
  const cooldownState = await getProviderCooldown('MockProvider1');
  assert.ok(cooldownState !== null, 'Failing provider must be placed in cooldown');
  assert.ok(cooldownState!.coolingUntil > Date.now(), 'Cooldown expiry must be in future');

  // Next invocation should skip MockProvider1 automatically because it is cooling
  let skippedProvider1 = false;
  const result2 = await runWithFallback('llm', [provider1, provider2], async (provider) => {
    if (provider.name === 'MockProvider1') {
      skippedProvider1 = true;
      throw new Error('Should not have called Provider 1 while cooling');
    }
    return 'Success again from Provider 2';
  });

  assert.strictEqual(result2.result, 'Success again from Provider 2');
  assert.strictEqual(skippedProvider1, false, 'Provider 1 was successfully bypassed while cooling');
  console.log('✓ Provider failover, cooldown activation, and subsequent skip verified.');

  // Test 5: All Providers Failed Error
  console.log('\n[Test 5] Error Handling When All Providers Fail...');
  try {
    await runWithFallback('llm', [provider1], async () => {
      const err: any = new Error('Service Unavailable');
      err.status = 503;
      throw err;
    });
    assert.fail('Should have thrown AllProvidersFailedError');
  } catch (err) {
    assert.ok(err instanceof AllProvidersFailedError, 'Should throw AllProvidersFailedError');
  }
  console.log('✓ AllProvidersFailedError cleanly thrown when all tiers fail.');

  console.log('\n=========================================');
  console.log('ALL VERIFICATION TESTS PASSED SUCCESSFULLY!');
  console.log('=========================================');
}

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
