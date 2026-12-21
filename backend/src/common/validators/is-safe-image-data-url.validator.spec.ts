import { validate } from 'class-validator';
import {
  IsSafeImageDataUrl,
  isSafeImageDataUrl,
} from './is-safe-image-data-url.validator';

class TestImageDto {
  @IsSafeImageDataUrl()
  image?: unknown;
}

class CustomMessageImageDto {
  @IsSafeImageDataUrl({ message: 'URL de imagem inválida' })
  image?: unknown;
}

describe('isSafeImageDataUrl', () => {
  it('accepts valid png, jpeg, jpg and webp base64 data URLs', () => {
    expect(isSafeImageDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe(true);
    expect(isSafeImageDataUrl('data:image/jpg;base64,abcd1234')).toBe(true);
    expect(isSafeImageDataUrl('data:image/webp;base64,UklGRh4AAABXRUJQ')).toBe(true);
  });

  it('accepts empty string, null and undefined', () => {
    expect(isSafeImageDataUrl('')).toBe(true);
    expect(isSafeImageDataUrl(null)).toBe(true);
    expect(isSafeImageDataUrl(undefined)).toBe(true);
  });

  it('rejects svg+xml, text/html, javascript URIs and http/https URLs', () => {
    expect(isSafeImageDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isSafeImageDataUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageDataUrl('https://example.com/logo.png')).toBe(false);
    expect(isSafeImageDataUrl('http://example.com/logo.png')).toBe(false);
  });

  it('rejects invalid base64 payloads and malformed data URLs', () => {
    expect(isSafeImageDataUrl('data:image/png;base64,')).toBe(false);
    expect(isSafeImageDataUrl('data:image/png;base64,abc!def')).toBe(false);
    expect(isSafeImageDataUrl('data:image/png;base64,abc===')).toBe(false);
    expect(isSafeImageDataUrl('data:image/png;base64,abc def')).toBe(false);
    expect(isSafeImageDataUrl('data:image/png,rawdata')).toBe(false);
  });

  it('rejects non-string values', () => {
    expect(isSafeImageDataUrl(123)).toBe(false);
    expect(isSafeImageDataUrl(true)).toBe(false);
    expect(isSafeImageDataUrl({ url: 'data:image/png;base64,abcd' })).toBe(false);
    expect(isSafeImageDataUrl(['data:image/png;base64,abcd'])).toBe(false);
  });
});

describe('@IsSafeImageDataUrl() decorator', () => {
  it('passes class-validator validate() for allowed data URLs and empty/null/undefined', async () => {
    const validValues: unknown[] = [
      'data:image/png;base64,iVBORw0KGgo=',
      'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      'data:image/jpg;base64,abcd1234',
      'data:image/webp;base64,UklGRh4AAABXRUJQ',
      '',
      null,
      undefined,
    ];

    for (const value of validValues) {
      const dto = new TestImageDto();
      dto.image = value;
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    }
  });

  it('fails class-validator validate() for unsafe or invalid values', async () => {
    const invalidValues: unknown[] = [
      'data:image/svg+xml;base64,PHN2Zz4=',
      'data:text/html;base64,PHNjcmlwdD4=',
      'javascript:alert(1)',
      'https://example.com/logo.png',
      'data:image/png;base64,invalid*chars',
      12345,
      { bad: true },
    ];

    for (const value of invalidValues) {
      const dto = new TestImageDto();
      dto.image = value;
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe('image');
    }
  });

  it('supports custom validationOptions message', async () => {
    const dto = new CustomMessageImageDto();
    dto.image = 'javascript:alert(1)';

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({
      isSafeImageDataUrl: 'URL de imagem inválida',
    });
  });
});
