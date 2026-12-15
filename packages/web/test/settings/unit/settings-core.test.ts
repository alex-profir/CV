// The one reading of the kept settings (012-settings contracts/keeping.md).
import { describe, expect, test } from 'vitest';
import { parseSettings } from '../../../src/settings/core.ts';

const DEFAULTS = { palette: 'graphite', wallpaper: 'moving', motion: 'system', transparency: 'system', text: 'default' };

describe('012-settings-FR-066: damaged, unknown and missing values fall back field by field', () => {
  test('nothing kept, damaged text and a non-object give the defaults', () => {
    expect(parseSettings(null)).toEqual(DEFAULTS);
    expect(parseSettings('{"format":1,"palette":"oc')).toEqual(DEFAULTS);
    expect(parseSettings('[1]')).toEqual(DEFAULTS);
    expect(parseSettings('null')).toEqual(DEFAULTS);
  });

  test('a format other than 1 is ignored whole', () => {
    expect(parseSettings('{"format":2,"palette":"ocean","text":"larger"}')).toEqual(DEFAULTS);
    expect(parseSettings('{"palette":"ocean"}')).toEqual(DEFAULTS);
  });

  test('an unknown value takes its default and the other fields are kept', () => {
    expect(parseSettings('{"format":1,"palette":"teal","wallpaper":"still","motion":"reduce","transparency":"solid","text":"largest"}')).toEqual({
      palette: 'graphite',
      wallpaper: 'still',
      motion: 'reduce',
      transparency: 'solid',
      text: 'largest',
    });
  });

  test('a missing key takes its default', () => {
    expect(parseSettings('{"format":1,"palette":"violet"}')).toEqual({ ...DEFAULTS, palette: 'violet' });
  });
});
