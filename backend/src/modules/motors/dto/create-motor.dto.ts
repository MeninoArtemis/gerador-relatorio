import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateMotorDto {
  @ApiProperty({ example: '966-26' })
  @IsString()
  @IsNotEmpty({ message: 'A O.S é obrigatória.' })
  @MaxLength(80)
  serviceOrder: string;

  @ApiPropertyOptional({ example: 'WEG' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  brand?: string | null;

  @ApiPropertyOptional({ example: 'W22' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  model?: string | null;

  @ApiPropertyOptional({ example: '25' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  cv?: string | null;

  @ApiPropertyOptional({ example: '380-660' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  volts?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  amperes?: string | null;

  @ApiPropertyOptional({ example: '1770' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  rpm?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  hz?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  insulation?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  ip?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  es?: string | null;

  @ApiPropertyOptional({ example: '200' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  coreLength?: string | null;

  @ApiPropertyOptional({ example: '175' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  coreDiameter?: string | null;

  @ApiPropertyOptional({ example: '48' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  slots?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  noLoadAmp?: string | null;

  @ApiPropertyOptional({ example: '10-12-14-16' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  pitch?: string | null;

  @ApiPropertyOptional({ example: '25' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  turns?: string | null;

  @ApiPropertyOptional({ example: '2x19-1x21' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  wire?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  seriesConnection?: string | null;

  @ApiPropertyOptional({ example: 'TRIANGULO' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  parallelConnection?: string | null;

  @ApiPropertyOptional({ example: '3' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  terminals?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  weightM?: string | null;

  @ApiPropertyOptional({ example: '6' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  groupB?: string | null;

  @ApiPropertyOptional({ example: '4' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  coilsPerGroup?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}
