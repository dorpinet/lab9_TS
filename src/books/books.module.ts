import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenreEntity } from '../genres/entities/genre.entity';
import { PublisherEntity } from '../publishers/entities/publisher.entity';
import { SharedModule } from '../shared/shared.module';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { BookEntity } from './entities/book.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([BookEntity, PublisherEntity, GenreEntity]),
    SharedModule,
  ],
  controllers: [BooksController],
  providers: [BooksService],
})
export class BooksModule {}