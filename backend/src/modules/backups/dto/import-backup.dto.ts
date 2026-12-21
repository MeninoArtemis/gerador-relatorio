import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { IsSafeImageDataUrl } from '../../../common/validators/is-safe-image-data-url.validator';

export class BackupCompanySettingsDto {
  @ApiProperty({ example: '38.585.501/0001-87' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  cnpj!: string;

  @ApiProperty({
    example: 'Av. José Amâncio Landriand - Liberdade - 629 - Liberdade',
  })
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

  @ApiPropertyOptional({
    description: 'Data URL da logo da empresa (base64)',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(5_000_000)
  @IsSafeImageDataUrl()
  logoDataUrl?: string | null;
}

export class BackupReportItemDto {
  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  @Max(1000)
  position!: number;

  @ApiProperty({ example: '01' })
  @IsString()
  @MaxLength(30)
  quantity!: string;

  @ApiProperty({ example: 'Bobinamento' })
  @IsString()
  @MaxLength(300)
  description!: string;

  @ApiProperty({ example: 3000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitCost!: number;
}

export class BackupReportDto {
  @ApiProperty({ example: '2026-12-21' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'reportDate must be YYYY-MM-DD' })
  reportDate!: string;

  @ApiProperty({ example: 'Anderson Souza' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  customer!: string;

  @ApiProperty({ example: '97276' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  serviceOrder!: string;

  @ApiProperty({ example: 'Motor 20 cv 4 Polos' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  componentId!: string;

  @ApiPropertyOptional({ description: 'Data URL da Foto 1', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000_000)
  @IsSafeImageDataUrl()
  photo1DataUrl?: string | null;

  @ApiPropertyOptional({ description: 'Data URL da Foto 2', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000_000)
  @IsSafeImageDataUrl()
  photo2DataUrl?: string | null;

  @ApiProperty({ enum: ReportStatus })
  @IsEnum(ReportStatus)
  status!: ReportStatus;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiProperty({ type: [BackupReportItemDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => BackupReportItemDto)
  items!: BackupReportItemDto[];
}

export class ImportBackupDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  @Max(1)
  schemaVersion!: number;

  @ApiPropertyOptional({ example: '2026-12-21T12:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  exportedAt?: string;

  @ApiPropertyOptional({ type: BackupCompanySettingsDto, nullable: true })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BackupCompanySettingsDto)
  companySettings?: BackupCompanySettingsDto | null;

  @ApiProperty({ type: [BackupReportDto] })
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => BackupReportDto)
  reports!: BackupReportDto[];
}
