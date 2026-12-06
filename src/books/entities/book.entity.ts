import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
  UpdateDateColumn,
} from 'typeorm';
import { GenreEntity } from '../../genres/entities/genre.entity';
import { PublisherEntity } from '../../publishers/entities/publisher.entity';

export enum CoverType {
  Hardcover = 'HARDCOVER',
  Paperback = 'PAPERBACK',
}

@Entity('books')
export class BookEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  slug: string;

  @Column({ type: 'decimal', precision: 8, scale: 2 })
  price: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  isbn: string;

  @Column({ type: 'integer' })
  pageCount: number;

  @Column({ type: 'varchar', length: 120 })
  author: string;

  @Column({ type: 'enum', enum: CoverType, default: CoverType.Paperback })
  coverType: CoverType;

  @ManyToOne(() => PublisherEntity, (pub) => pub.books, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'publisher_id' })
  publisher: Relation<PublisherEntity> | null;

  @ManyToMany(() => GenreEntity, (genre) => genre.books, { cascade: true })
  @JoinTable({
    name: 'book_genres',
    joinColumn: { name: 'book_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'genre_id', referencedColumnName: 'id' },
  })
  genres: GenreEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}