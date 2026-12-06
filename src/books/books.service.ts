import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { GenreEntity } from '../genres/entities/genre.entity';
import { PublisherEntity } from '../publishers/entities/publisher.entity';
import { SlugService } from '../shared/slug/slug.service';
import { CreateBookDto } from './dto/create-book.dto';
import { FindBooksQueryDto } from './dto/find-books-query.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { BookEntity } from './entities/book.entity';

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(BookEntity)
    private readonly bookRepo: Repository<BookEntity>,
    @InjectRepository(PublisherEntity)
    private readonly pubRepo: Repository<PublisherEntity>,
    @InjectRepository(GenreEntity)
    private readonly genreRepo: Repository<GenreEntity>,
    private readonly slugService: SlugService,
  ) {}

  findAll({ genre, genreId }: FindBooksQueryDto): Promise<BookEntity[]> {
    const qb = this.bookRepo
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.publisher', 'publisher')
      .leftJoinAndSelect('book.genres', 'genre')
      .orderBy('book.createdAt', 'DESC');

    if (genre) {
      qb.innerJoin('book.genres', 'genreByName').andWhere(
        'genreByName.name = :genre',
        { genre: genre.toLowerCase() },
      );
    }
    if (genreId) {
      qb.innerJoin('book.genres', 'genreById').andWhere(
        'genreById.id = :genreId',
        { genreId },
      );
    }
    return qb.getMany();
  }

  async findOne(id: string): Promise<BookEntity> {
    const book = await this.bookRepo.findOne({
      where: { id },
      relations: { publisher: true, genres: true },
    });
    if (!book) {
      throw new NotFoundException(`book ${id} not found`);
    }
    return book;
  }

  async create(dto: CreateBookDto): Promise<BookEntity> {
    const { publisherId, genres, ...data } = dto;
    const isbn = this.normalizeIsbn(data.isbn);
    await this.assertIsbnUnique(isbn);
    await this.assertPubExists(publisherId);
    const saved = await this.bookRepo.save(
      this.bookRepo.create({
        ...data,
        isbn,
        slug: this.slugService.generateSlug(data.title),
        publisher: publisherId ? { id: publisherId } : null,
        genres: genres ? await this.resolveGenres(genres) : [],
      }),
    );
    return this.findOne(saved.id);
  }

  async update(id: string, dto: UpdateBookDto): Promise<BookEntity> {
    const { publisherId, genres, ...changes } = dto;
    const book = await this.findOne(id);
    Object.assign(book, changes);
    if (changes.isbn) {
      book.isbn = this.normalizeIsbn(changes.isbn);
      await this.assertIsbnUnique(book.isbn, id);
    }
    if (changes.title) {
      book.slug = this.slugService.generateSlug(changes.title);
    }
    if (publisherId !== undefined) {
      await this.assertPubExists(publisherId);
      book.publisher = publisherId
        ? ({ id: publisherId } as PublisherEntity)
        : null;
    }
    if (genres) {
      book.genres = await this.resolveGenres(genres);
    }
    await this.bookRepo.save(book);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.bookRepo.delete(id);
  }

  private async resolveGenres(names: string[]): Promise<GenreEntity[]> {
    const uniq = [...new Set(names.map((n) => n.trim().toLowerCase()))];
    const found = await this.genreRepo.findBy({ name: In(uniq) });
    const known = new Set(found.map((g) => g.name));
    const fresh = uniq
      .filter((name) => !known.has(name))
      .map((name) => this.genreRepo.create({ name }));
    return [...found, ...fresh];
  }

  private normalizeIsbn(isbn: string): string {
    return isbn.replace(/[-\s]/g, '').toUpperCase();
  }

  private async assertIsbnUnique(
    isbn: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.bookRepo.findOneBy({ isbn });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException(`book with isbn ${isbn} already exists`);
    }
  }

  private async assertPubExists(id?: string | null): Promise<void> {
    if (id && !(await this.pubRepo.existsBy({ id }))) {
      throw new NotFoundException(`publisher ${id} not found`);
    }
  }
}