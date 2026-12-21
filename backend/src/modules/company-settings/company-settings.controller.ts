import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { CompanySettingsService } from './company-settings.service';
import { UpdateCompanySettingsDto } from './dto/update-company-settings.dto';

@ApiTags('company-settings')
@ApiBearerAuth()
@Controller('company-settings')
export class CompanySettingsController {
  constructor(private readonly companySettingsService: CompanySettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Obter configurações da empresa' })
  get() {
    return this.companySettingsService.get();
  }

  @Put()
  @ApiOperation({ summary: 'Atualizar configurações da empresa' })
  update(
    @Body() dto: UpdateCompanySettingsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.companySettingsService.upsert(dto, user.userId);
  }
}
