import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { IsSafeImageDataUrl } from '../../../common/validators/is-safe-image-data-url.validator';

export class UpdateCompanySettingsDto {
  @ApiProperty({ example: '38.585.501/0001-87' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  cnpj!: string;

  @ApiProperty({ example: 'Av. José Amâncio Landriand - Liberdade - 629 - Liberdade' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  address!: string;

  @ApiProperty({ example: '58660-000' })
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  cep!: string;

  @ApiProperty({ example: '(83) 3326-6362' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  phone!: string;

  @ApiProperty({ example: 'Cristiena Barbosa Santos' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  technicalResponsible!: string;

  @ApiProperty({ example: 'Campina Grande' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  city!: string;

  @ApiPropertyOptional({ description: 'Data URL da logo da empresa (base64)' })
  @IsOptional()
  @IsString()
  @MaxLength(5_000_000)
  @IsSafeImageDataUrl()
  logoDataUrl?: string | null;
}
