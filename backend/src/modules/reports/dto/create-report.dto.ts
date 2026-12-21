import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { IsSafeImageDataUrl } from '../../../common/validators/is-safe-image-data-url.validator';

export class ReportItemInputDto {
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

export class CreateReportDto {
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

  @ApiPropertyOptional({ description: 'Data URL da Foto 1' })
  @IsOptional()
  @IsString()
  @MaxLength(10_000_000)
  @IsSafeImageDataUrl()
  photo1DataUrl?: string | null;

  @ApiPropertyOptional({ description: 'Data URL da Foto 2' })
  @IsOptional()
  @IsString()
  @MaxLength(10_000_000)
  @IsSafeImageDataUrl()
  photo2DataUrl?: string | null;

  @ApiPropertyOptional({ enum: ReportStatus, default: ReportStatus.FINALIZED })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiProperty({ type: [ReportItemInputDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ReportItemInputDto)
  items!: ReportItemInputDto[];
}
