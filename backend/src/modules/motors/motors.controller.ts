import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { CreateMotorDto } from './dto/create-motor.dto';
import { MotorQueryDto } from './dto/motor-query.dto';
import { UpdateMotorDto } from './dto/update-motor.dto';
import { MotorsService } from './motors.service';

@ApiTags('motors')
@ApiBearerAuth()
@Controller('motors')
export class MotorsController {
  constructor(private readonly motorsService: MotorsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar histórico de fichas de motores' })
  findAll(@Query() query: MotorQueryDto) {
    return this.motorsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar ficha de motor por ID' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.motorsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar ficha de bobinamento de motor' })
  create(
    @Body() dto: CreateMotorDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.motorsService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar ficha de bobinamento de motor' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMotorDto,
  ) {
    return this.motorsService.update(id, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicar ficha de bobinamento de motor' })
  duplicate(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.motorsService.duplicate(id, user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir ficha de bobinamento de motor' })
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.motorsService.remove(id);
  }
}
