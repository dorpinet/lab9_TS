import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsISBN,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';
import { CoverType } from '../entities/book.entity';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  readonly title!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999.99)
  readonly price!: number;

  @IsISBN()
  readonly isbn!: string;

  @IsInt()
  @IsPositive()
  readonly pageCount!: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  readonly author!: string;

  @IsOptional()
  @IsEnum(CoverType)
  readonly coverType?: CoverType;

  @IsOptional()
  @IsUUID()
  readonly publisherId?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(50, { each: true })
  readonly genres?: string[];
}