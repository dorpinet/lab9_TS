import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { CreatePublisherDto } from './dto/create-publisher.dto';
import { PublisherEntity } from './entities/publisher.entity';
import { PublishersService } from './publishers.service';

@Controller('publishers')
export class PublishersController {
  constructor(private readonly pubService: PublishersService) {}

  @Public()
  @Get()
  findAll(): Promise<PublisherEntity[]> {
    return this.pubService.findAll();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<PublisherEntity> {
    return this.pubService.findOne(id);
  }

  @Roles(Role.Editor, Role.Admin)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePublisherDto): Promise<PublisherEntity> {
    return this.pubService.create(dto);
  }
}