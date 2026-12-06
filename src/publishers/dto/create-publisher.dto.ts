import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePublisherDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  readonly name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  readonly country?: string;
}