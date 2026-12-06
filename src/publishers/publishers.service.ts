import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePublisherDto } from './dto/create-publisher.dto';
import { PublisherEntity } from './entities/publisher.entity';

@Injectable()
export class PublishersService {
  constructor(
    @InjectRepository(PublisherEntity)
    private readonly pubRepo: Repository<PublisherEntity>,
  ) {}

  findAll(): Promise<PublisherEntity[]> {
    return this.pubRepo.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<PublisherEntity> {
    const pub = await this.pubRepo.findOne({
      where: { id },
      relations: { books: true },
    });
    if (!pub) {
      throw new NotFoundException(`publisher ${id} not found`);
    }
    return pub;
  }

  async create(dto: CreatePublisherDto): Promise<PublisherEntity> {
    if (await this.pubRepo.existsBy({ name: dto.name })) {
      throw new ConflictException(`publisher ${dto.name} already exists`);
    }
    return this.pubRepo.save(this.pubRepo.create(dto));
  }
}