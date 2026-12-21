import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class ResetDataDto {
  @ApiProperty({ example: 'APAGAR DADOS' })
  @IsString()
  confirmation!: string;
}
