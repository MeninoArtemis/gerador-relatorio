import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

const SAFE_IMAGE_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/**
 * Checks whether a value is empty (`''`, `null`, `undefined`) or a base64
 * data URL for a supported raster image format (`png`, `jpeg`, `jpg`, `webp`).
 */
export function isSafeImageDataUrl(value: unknown): boolean {
  if (value === null || value === undefined || value === '') {
    return true;
  }

  if (typeof value !== 'string') {
    return false;
  }

  return SAFE_IMAGE_DATA_URL_REGEX.test(value);
}

/**
 * Validates that a property is empty or a safe raster image base64 data URL.
 */
export function IsSafeImageDataUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isSafeImageDataUrl',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          return isSafeImageDataUrl(value);
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} must be a valid base64 data URL for png, jpeg, jpg, or webp images`;
        },
      },
    });
  };
}
