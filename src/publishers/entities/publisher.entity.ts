import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { BookEntity } from '../../books/entities/book.entity';

@Entity('publishers')
export class PublisherEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string | null;

  @OneToMany(() => BookEntity, (book) => book.publisher)
  books: BookEntity[];
}