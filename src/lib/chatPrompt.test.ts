import { describe, it, expect } from 'vitest';
import { buildChatSystemInstruction } from './chatPrompt';

describe('buildChatSystemInstruction', () => {
  it('asks for Devanagari in Hindi', () => {
    expect(buildChatSystemInstruction('hi')).toMatch(/Devanagari/);
  });
  it('asks for Bengali script in Bengali', () => {
    expect(buildChatSystemInstruction('bn')).toMatch(/Bengali script/);
  });
  it('keeps the safety rules for English', () => {
    const s = buildChatSystemInstruction('en');
    expect(s).toMatch(/English/);
    expect(s).toMatch(/untrusted/);
  });
});
