import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { StoresService } from './stores.service';

@ApiTags('Stores')
@ApiBearerAuth('access-token')
@Controller('stores')
export class StoresController {
  constructor(private readonly stores: StoresService) {}

  @Get()
  list() {
    return this.stores.listPublic();
  }

  @Get('mine')
  listMine(@CurrentUser() user: Express.User) {
    return this.stores.listMine(user.id, user.roles);
  }

  @Get(':id')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.stores.getByIdPublic(id);
  }

  @Post()
  @ApiBody({ type: CreateStoreDto })
  create(@CurrentUser() user: Express.User, @Body() dto: CreateStoreDto) {
    return this.stores.create(user.id, user.roles, dto);
  }

  @Patch(':id')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiBody({ type: UpdateStoreDto })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
    @Body() dto: UpdateStoreDto,
  ) {
    return this.stores.update(id, user.id, user.roles, dto);
  }
}
