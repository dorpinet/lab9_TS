import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { BookEntity } from '../../books/entities/book.entity';

@Entity('genres')
export class GenreEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  name: string;

  @ManyToMany(() => BookEntity, (book) => book.genres)
  books: BookEntity[];
}