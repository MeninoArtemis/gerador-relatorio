import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { BackupsService } from './backups.service';
import { ImportBackupDto } from './dto/import-backup.dto';
import { ResetDataDto } from './dto/reset-data.dto';

@ApiTags('backups')
@ApiBearerAuth()
@Controller('backups')
export class BackupsController {
  constructor(private readonly backupsService: BackupsService) {}

  @Get('export')
  @ApiOperation({ summary: 'Exportar backup JSON dos relatórios e configurações' })
  exportAll() {
    return this.backupsService.exportAll();
  }

  @Post('import')
  @ApiOperation({ summary: 'Importar backup JSON' })
  importAll(
    @Body() payload: ImportBackupDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.backupsService.importAll(payload, user.userId);
  }

  @Post('reset')
  @ApiOperation({ summary: 'Apagar todos os relatórios mediante confirmação' })
  resetAll(@Body() dto: ResetDataDto) {
    return this.backupsService.resetAll(dto.confirmation);
  }
}
