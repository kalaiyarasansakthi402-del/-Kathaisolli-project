import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateResumableStorageUploadDto {
  @ApiProperty({ example: 'kathaisolli/books/story-1/chapters/ch-1.mp3' })
  @IsString()
  @MaxLength(500)
  @Matches(/^kathaisolli\/[a-zA-Z0-9._/-]+$/, {
    message: 'storagePath must start with kathaisolli/ and contain only safe characters.',
  })
  storagePath!: string;

  @ApiProperty({ example: 'audio/mpeg' })
  @IsString()
  @MaxLength(120)
  contentType!: string;

  @ApiPropertyOptional({ example: 1048576 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2 * 1024 * 1024 * 1024)
  fileSizeBytes?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  customMetadata?: Record<string, string>;
}

export class UploadSmallStorageFileDto {
  @ApiProperty({ example: 'kathaisolli/books/story-1/cover/cover.jpg' })
  @IsString()
  @MaxLength(500)
  @Matches(/^kathaisolli\/[a-zA-Z0-9._/-]+$/, {
    message: 'storagePath must start with kathaisolli/ and contain only safe characters.',
  })
  storagePath!: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  @MaxLength(120)
  contentType!: string;

  @ApiProperty({ description: 'Base64-encoded file payload (max ~3MB raw / 4MB base64)' })
  @IsString()
  @MaxLength(4_500_000)
  base64Data!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  customMetadata?: Record<string, string>;
}
